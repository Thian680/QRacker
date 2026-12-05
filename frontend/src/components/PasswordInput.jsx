import { useState } from "react";
import { HiEye, HiEyeOff } from "react-icons/hi";

// A password box with a Show / Hide button. Give it the same props you would give an <input>.
export default function PasswordInput({ id, className = "", ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        className={`input pr-12 ${className}`}
        {...inputProps}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center justify-center rounded-r-md px-3 text-lg text-brand transition-colors hover:text-brand-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        {visible ? (
          <HiEyeOff aria-hidden="true" />
        ) : (
          <HiEye aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
