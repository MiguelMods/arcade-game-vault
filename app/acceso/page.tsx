// Claude Touch This: account screen. ?modo=registro opens the sign up tab, ?aviso=enlace reports a bad email link
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

// searchParams must be read inside Suspense to keep navigations instant
export default function AuthPage({ searchParams }: PageProps<"/acceso">) {
  return (
    <Suspense fallback={null}>
      <AuthScreen searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthScreen({ searchParams }: Pick<PageProps<"/acceso">, "searchParams">) {
  const { modo, aviso } = await searchParams;
  const initialTab = modo === "registro" ? "signUp" : "signIn";

  // The key restarts the form when the mode changes without leaving the route
  return <AuthForm key={initialTab} initialTab={initialTab} hasBadLink={aviso === "enlace"} />;
}
