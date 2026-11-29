import logoPngPath from "#static/logo.png";
import "./header.css";
import { UserInfo } from "./userinfo";

export function Header() {
  return (
    <header>
      <a href="/" className="logo">
        <img src={logoPngPath} /> Kitchen Sync
      </a>
      <UserInfo />
    </header>
  );
}
