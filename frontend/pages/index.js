import { useEffect } from "react";
import AuthenticationStore from "../stores/authentication";

const IndexPage = () => {
  const auth = AuthenticationStore.useContainer();

  useEffect(() => {
    if (auth.isPending) return;

    window.location.replace(auth.isAuthenticated ? "/home" : "/login");
  }, [auth.isPending, auth.isAuthenticated]);

  return (
    <main
      role="status"
      aria-live="polite"
      style={{
        minHeight: "45vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 16px",
        textAlign: "center",
      }}
    >
      <p>{auth.isPending ? "Loading your account..." : "Redirecting..."}</p>
    </main>
  );
};

export default IndexPage;
