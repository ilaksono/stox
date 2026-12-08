import { AuthForm } from "./auth-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Stox</h1>
        <p className="text-sm text-zinc-500">
          Track your portfolio and get an AI second opinion on each position.
        </p>
      </div>
      <AuthForm />
    </main>
  );
}
