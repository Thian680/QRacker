import {
  AlignmentType, BorderStyle, Document, Packer, Paragraph, ShadingType,
  Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";
import { nameParts } from "./names.js";
import { formatDate, formatTime } from "./time.js";

const FONT = "Arial";
const COLUMNS = [
  { title: "No.", width: 500 },
  { title: "Surname", width: 1700 },
  { title: "Given name(s)", width: 1900 },
  { title: "Student ID", width: 2400 },
  { title: "Status", width: 900 },
  { title: "Time in", width: 1000 },
  { title: "Remarks", width: 1238 },
];
const TABLE_WIDTH = COLUMNS.reduce((sum, column) => sum + column.width, 0);
const YEAR_NAMES = { 1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year" };

const line = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
const borders = { top: line, bottom: line, left: line, right: line };

function cell(text, width, { bold = false, fill, span = 1 } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    columnSpan: span,
    borders,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined,
    children: [new Paragraph({ children: [new TextRun({ text: String(text ?? ""), bold, font: FONT, size: 20 })] })],
  });
}

const headerRow = () =>
  new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: COLUMNS.map((column) => cell(column.title, column.width, { bold: true, fill: "D9E8DF" })),
  });

const yearRow = (year, count) =>
  new TableRow({
    cantSplit: true,
    children: [cell(`${YEAR_NAMES[year] || "Year level not set"} (${count})`, TABLE_WIDTH, { bold: true, fill: "EFEFEF", span: COLUMNS.length })],
  });

function studentRow(number, record) {
  const { last, first } = nameParts(record);
  const timeIn = record.recorded ? formatTime(record.scanned_at.slice(11)) : "";
  const values = [number, last, first, record.student_id, capitalize(record.status), timeIn, record.remarks];
  return new TableRow({
    cantSplit: true,
    children: values.map((value, index) => cell(value, COLUMNS[index].width)),
  });
}

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

// Group the (already sorted) records by year level.
function groupByYear(records) {
  const groups = new Map();
  for (const record of records) {
    if (!groups.has(record.year_level)) groups.set(record.year_level, []);
    groups.get(record.year_level).push(record);
  }
  return groups;
}

const centered = (text, options) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
    children: [new TextRun({ text, font: FONT, ...options })],
  });

// Builds the downloadable attendance sheet: title, summary, then one table grouped by year level.
export async function buildAttendanceDocx({ session, records, summary }) {
  const rows = [headerRow()];
  for (const [year, students] of groupByYear(records)) {
    rows.push(yearRow(year, students.length));
    students.forEach((student, index) => rows.push(studentRow(index + 1, student)));
  }

  const body =
    records.length === 0
      ? [centered("There are no approved students yet.", { size: 22 })]
      : [
          new Table({
            width: { size: TABLE_WIDTH, type: WidthType.DXA },
            columnWidths: COLUMNS.map((column) => column.width),
            rows,
          }),
        ];

  const document = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        children: [
          centered(session.title, { bold: true, size: 36 }),
          centered(
            `${formatDate(session.session_date)}, ${formatTime(session.start_time)} to ${formatTime(session.end_time)} (late after ${formatTime(session.late_after)})`,
            { size: 22, color: "444444" }
          ),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
            children: [
              new TextRun({
                text: `Present: ${summary.present}    Late: ${summary.late}    Absent: ${summary.absent}`,
                font: FONT,
                size: 22,
                bold: true,
              }),
            ],
          }),
          ...body,
        ],
      },
    ],
  });

  return Packer.toBuffer(document);
}
