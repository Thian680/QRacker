import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { yearLabel } from "../lib/format";
import { isValidStudentId, STUDENT_ID_EXAMPLE } from "../lib/studentId";
import { useAction } from "../lib/useAction";
import Notice from "../components/Notice";
import PasswordInput from "../components/PasswordInput";
import Modal from "../components/Modal";
import WebcamCapture from "../components/WebcamCapture";

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Phones and tablets can open the camera directly. On a computer there is only the file picker.
const HAS_CAMERA_BUTTON = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);

// Computers with a webcam: the file input cannot open it, so we use the browser camera API instead.
const HAS_WEBCAM = !HAS_CAMERA_BUTTON && typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

// A button that opens the file picker (or, with `camera`, the phone camera).
function PickButton({ text, camera, onPick }) {
  return (
    <label className="btn btn-secondary btn-sm cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-brand">
      {text}
      <input
        type="file"
        accept={IMAGE_TYPES.join(",")}
        capture={camera}
        className="sr-only"
        onChange={(event) => {
          onPick(event.target.files?.[0] || null);
          event.target.value = ""; // lets the student pick the same photo again
        }}
      />
    </label>
  );
}

// One photo: a preview, plus "Take a photo" (phones), "Use webcam" (computers) and "Choose from gallery" buttons.
function PhotoPicker({ label, help, camera, file, onChange }) {
  const [webcamOpen, setWebcamOpen] = useState(false);
  const preview = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pickText = HAS_CAMERA_BUTTON
    ? "Choose from gallery"
    : file
      ? "Choose a different photo"
      : "Choose a photo";

  return (
    <div role="group" aria-label={label}>
      <p className="label">{label}</p>
      <div className="flex items-start gap-3">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-line bg-paper text-xs text-muted">
          {preview ? (
            <img
              src={preview}
              alt={`${label} preview`}
              className="h-full w-full object-cover"
            />
          ) : (
            "No photo"
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {HAS_CAMERA_BUTTON && (
              <PickButton
                text="Take a photo"
                camera={camera}
                onPick={onChange}
              />
            )}
            {HAS_WEBCAM && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setWebcamOpen(true)}
              >
                Use webcam
              </button>
            )}
            <PickButton text={pickText} onPick={onChange} />
          </div>
          <p className="help">{help}</p>
        </div>
      </div>

      <Modal
        open={webcamOpen}
        onClose={() => setWebcamOpen(false)}
        title={label}
      >
        {webcamOpen && (
          <WebcamCapture
            facing={camera}
            onCapture={(photo) => {
              onChange(photo);
              setWebcamOpen(false);
            }}
            onCancel={() => setWebcamOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
}

function photoProblem(file, name) {
  if (!file) return `${name} is required.`;
  if (!IMAGE_TYPES.includes(file.type)) return `${name} must be a JPG, PNG, or WEBP image.`;
  if (file.size > MAX_BYTES) return `${name} must be 5 MB or smaller.`;
  return "";
}

const EMPTY_FORM = { last_name: "", first_name: "", student_id: "", email: "", year_level: "", password: "", confirm: "" };

export default function Register() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [idPhoto, setIdPhoto] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const submit = useAction();

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  // Returns the first thing wrong with the form, or "" if it looks fine.
  function findProblem() {
    if (!isValidStudentId(form.student_id)) return "Student ID must look like ESU-PAGA-1234-12345 or 1234-12345.";
    if (form.password.length < 8) return "Password must be at least 8 characters.";
    if (form.password !== form.confirm) return "The two passwords do not match.";
    if (!agreed) return "You must agree to the privacy notice to register.";
    return photoProblem(idPhoto, "ID photo") || photoProblem(selfie, "Selfie");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const problem = findProblem();
    setFormError(problem);
    if (problem) return;

    const data = new FormData();
    for (const field of ["last_name", "first_name", "student_id", "email", "year_level", "password"]) {
      data.append(field, form[field].trim());
    }
    data.append("id_photo", idPhoto);
    data.append("selfie", selfie);
    data.append("privacy_consent", "true");

    if (await submit.run(() => api.register(data))) setDone(true);
  }

  if (done) {
    return (
      <div className="page max-w-lg">
        <div className="card p-6">
          <h1 className="page-title">Registration submitted</h1>
          <p className="mt-3 text-muted">
            Your account is waiting for the department admin to approve it. We
            will email {form.email.trim()} when it has been reviewed, so check
            your spam and junk folder too. You can log in once you're approved.
          </p>
          <Link to="/" className="btn btn-secondary mt-6">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page max-w-2xl">
      <h1 className="page-title">Create your account</h1>
      <p className="mt-2 text-muted">
        Every field is required. The admin uses your ID photo and selfie to
        confirm it is really you.
      </p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-5 p-5 sm:p-6">
        <Notice>{formError || submit.error}</Notice>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="last_name" className="label">
              Surname
            </label>
            <input
              id="last_name"
              className="input"
              placeholder="e.g. Dela Cruz"
              value={form.last_name}
              onChange={set("last_name")}
              maxLength={60}
              autoComplete="family-name"
              required
            />
          </div>
          <div>
            <label htmlFor="first_name" className="label">
              Given name(s)
            </label>
            <input
              id="first_name"
              className="input"
              placeholder="e.g. Juan Miguel"
              value={form.first_name}
              onChange={set("first_name")}
              maxLength={80}
              autoComplete="given-name"
              required
            />
          </div>
          <div>
            <label htmlFor="student_id" className="label">
              Student ID number
            </label>
            <input
              id="student_id"
              className="input"
              placeholder={STUDENT_ID_EXAMPLE}
              value={form.student_id}
              onChange={set("student_id")}
              maxLength={25}
              required
            />
            <p className="help">You can leave out the ESU-PAGA part.</p>
          </div>
          <div>
            <label htmlFor="year_level" className="label">
              Year level
            </label>
            <select
              id="year_level"
              className="input"
              value={form.year_level}
              onChange={set("year_level")}
              required
            >
              <option value="" disabled>
                Choose year level
              </option>
              {[1, 2, 3, 4].map((year) => (
                <option key={year} value={year}>
                  {yearLabel(year)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="input"
              placeholder="e.g. juan@example.com"
              value={form.email}
              onChange={set("email")}
              maxLength={100}
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <PasswordInput
              id="password"
              value={form.password}
              onChange={set("password")}
              autoComplete="new-password"
              required
            />
            <p className="help">At least 8 characters.</p>
          </div>
          <div>
            <label htmlFor="confirm" className="label">
              Confirm password
            </label>
            <PasswordInput
              id="confirm"
              value={form.confirm}
              onChange={set("confirm")}
              autoComplete="new-password"
              required
            />
          </div>
        </div>

        <div className="space-y-5 border-t border-line pt-5">
          <PhotoPicker
            label="Photo of your student ID"
            help="Make sure your name and ID number are readable."
            camera="environment"
            file={idPhoto}
            onChange={setIdPhoto}
          />
          <PhotoPicker
            label="Selfie"
            help="Face the camera in good light. This becomes your profile picture."
            camera="user"
            file={selfie}
            onChange={setSelfie}
          />
          <p className="text-sm text-muted">
            Your ID photo is only used for verification and is deleted as soon
            as the admin approves or rejects your account. Your selfie is kept
            as your profile picture if you are approved, and deleted if you are
            not.
          </p>
        </div>

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 shrink-0 accent-brand"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            required
          />
          <span>
            I agree that QRacker may collect and use my name, student ID,
            email, ID photo, and selfie to verify my identity and record my
            attendance, as described above, in line with the Data Privacy Act
            of 2012.
          </span>
        </label>

        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={submit.busy}
        >
          {submit.busy ? "Submitting..." : "Submit registration"}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-brand underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
