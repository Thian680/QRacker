import Avatar from "./Avatar";

// Profile picture, name, and student ID: used in the student tables.
export default function StudentCell({ name, studentId, avatarUrl }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} src={avatarUrl} />
      <div>
        <p className="font-semibold">{name}</p>
        <p className="text-muted">{studentId}</p>
      </div>
    </div>
  );
}
