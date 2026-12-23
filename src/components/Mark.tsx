/** The Newsac flame, redrawn as vectors from the supplied logo. Colour follows the text. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="396 335 648 773" aria-hidden="true">
      <path d="M803 364V472L1043 335V784A323 323 0 1 1 558.5 504.3Z" fill="currentColor" />
      <path d="M851 593V861A155 155 0 1 1 618.5 726.8Z" className="mark-core" />
    </svg>
  )
}
