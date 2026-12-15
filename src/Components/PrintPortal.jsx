import { createPortal } from "react-dom";

// Renders children straight into <body>, outside the app shell. On screen it is hidden; when printing, the whole
// app (#root) is hidden instead, so the sidebar/menus never take up space and no blank page is printed.
const PrintPortal = ({ children }) => createPortal(<div className="print-portal">{children}</div>, document.body);

export default PrintPortal;
