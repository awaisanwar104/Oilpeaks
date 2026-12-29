// A template re-mounts on every navigation (unlike a layout), so wrapping the
// page in it replays a subtle fade/slide-in on each route change — a native-
// feeling transition without a heavy animation library.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
