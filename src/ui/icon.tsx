const drawings = {
  edit: <path d="M4 20l1-4L16 5a2 2 0 0 1 3 3L8 19zM14 7l3 3" />,
  remove: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  move: <path d="M4 12h11M11 7l5 5-5 5M20 4v16" />,
  check: <path d="M5 12l5 5 9-10" />,
  add: <path d="M12 5v14M5 12h14" />,
  save: <path d="M6 3h12v18l-6-4-6 4z" />,
  download: <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />,
  upload: <path d="M12 15V4m-5 5 5-5 5 5M5 20h14" />,
  room: <path d="M3 21h18M6 21V3h12v18M14 12h.01" />,
  home: <path d="M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6" />,
  tune: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6h4V4zM6 14v6h4v-6z" />,
  next: <path d="M9 5l7 7-7 7" />,
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
    </>
  ),
};

export type IconName = keyof typeof drawings;

/** The drawing beside a control's words, which name it: the drawing is not read. */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      {drawings[name]}
    </svg>
  );
}
