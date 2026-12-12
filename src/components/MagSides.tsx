/** حاشيتا صندوق المقال: عنصران حقيقيان ليكون لهما تأثير عند التأشير (magazine.css) */
export function MagSides() {
  return (
    <>
      <span className="mag-side mag-side-r" aria-hidden />
      <span className="mag-side mag-side-l" aria-hidden />
    </>
  );
}
