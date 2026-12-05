import Link from "next/link";
import { Eye } from "lucide-react";

export default function DocumentPreviewLink({ id, label = "Preview" }: { id: string; label?: string }) {
  return <Link className="document-preview-link" href={`/api/documents/${encodeURIComponent(id)}`} target="_blank" rel="noreferrer"><Eye size={14} />{label}</Link>;
}
