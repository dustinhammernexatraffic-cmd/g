import { toHtml } from "@/lib/markdown";

export const Markdown = ({ text, className = "" }: { text: string; className?: string }) => <div className={`prose ${className}`} dangerouslySetInnerHTML={{ __html: toHtml(text) }} />;
