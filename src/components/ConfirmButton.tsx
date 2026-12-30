"use client";

export default function ConfirmButton({ message }: { message: string }) {
  return (
    <button type="submit" className="danger" onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      Delete
    </button>
  );
}
