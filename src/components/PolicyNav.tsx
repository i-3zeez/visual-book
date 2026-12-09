/** توقيع موحّد أسفل صفحات السياسات */
export function PolicySign({ text = "أُسرَة مَرقوم" }: { text?: string }) {
  return (
    <footer className="owner-sign">
      <p className="owner-name">{text}</p>
    </footer>
  );
}
