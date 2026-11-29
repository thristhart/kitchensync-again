import { userStore, useUserInfoQuery } from "#data/user.ts";
import { useStore } from "zustand";
import {
    MagicLinkLogin as LoginPrompt,
    LogoutButton,
    PasskeyRegistration,
} from "./login";
import { Popover } from "./popover";
import "./userinfo.css";

export function UserInfo() {
  const user = useStore(userStore);
  const userInfoQuery = useUserInfoQuery();
  if (!user.access_token) {
    return (
      <Popover
        className="userInfoButton"
        popoverContent={<LoginPrompt />}
        popoverClassName="userInfoPopover"
      >
        login
      </Popover>
    );
  }
  if (!userInfoQuery.data) {
    return null;
  }
  return (
    <Popover
      className="userInfoButton"
      popoverContent={<UserSettings />}
      popoverClassName="userInfoPopover"
    >
      {userInfoQuery.data?.display_name ?? userInfoQuery.data?.email}
    </Popover>
  );
}

function UserSettings() {
  return (
    <>
      <PasskeyRegistration />
      <LogoutButton />
    </>
  );
}
