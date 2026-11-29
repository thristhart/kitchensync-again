import { NotificationType, notificationsState, type Notification } from "#data/notifications.ts";
import { useStore } from "zustand";
import { PasskeyRegistration } from "./login";
import "./notifications.css";


export function Notifications() {
  const notificationStore = useStore(notificationsState);
  const notifications = notificationStore.getNotifications();

  if (notifications.length === 0) {
    return null;
  }
  return (
    <div className="notifications">
      {notifications.map((notification) => (
        <Notification
          key={notification.id}
          notification={notification}
          dismiss={() => notificationStore.deleteNotification(notification)}
        />
      ))}
    </div>
  );
}

interface NotificationProps {
  notification: Notification;
  dismiss: () => void;
}
function Notification(props: NotificationProps) {
  const RenderComponent = getNotificationRenderer(props.notification);
  return <RenderComponent {...props} />;
}

function getNotificationRenderer(
  notification: Notification
): React.ComponentType<NotificationProps> {
  switch (notification.type) {
    case NotificationType.PasskeyNag:
      return PasskeyNagNotification;
    case NotificationType.Error:
      return ErrorNotification;
    case NotificationType.Success:
      return SuccessNotification;
  }
}

function PasskeyNagNotification(props: NotificationProps) {
  return (
    <span className="notification passkeynag">
      <PasskeyRegistration onClick={props.dismiss}>
        To make future logins easier, click here to create a Passkey!
      </PasskeyRegistration>
      <button onClick={props.dismiss}>x</button>
    </span>
  );
}

function ErrorNotification(props: NotificationProps) {
  const errorMessage = props.notification.data as string;
  return (
    <span className="notification errorNotification">
      {errorMessage}
      <button onClick={props.dismiss}>x</button>
    </span>
  );
}

function SuccessNotification(props: NotificationProps) {
  const successMessage = props.notification.data as string;
  return (
    <span className="notification successNotification">
      {successMessage}
      <button onClick={props.dismiss}>x</button>
    </span>
  );
}
