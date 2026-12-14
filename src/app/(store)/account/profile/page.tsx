import { changePassword, updateProfile } from "@/app/actions/account";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireUser } from "@/lib/auth";

export default async function Profile() {
  const user = await requireUser("/account/profile");
  return (
    <div className="grid max-w-xl gap-14">
      <section>
        <h2 className="h2 mb-6">Your details</h2>
        <ActionForm action={updateProfile}>
          <Field name="name" label="Full name" defaultValue={user.name} autoComplete="name" />
          <Field name="phone" label="Mobile number" type="tel" defaultValue={user.phone} autoComplete="tel" optional />
          <Submit className="btn btn-primary justify-self-start" busy="Saving">Save details</Submit>
        </ActionForm>
      </section>
      <section>
        <h2 className="h2 mb-6">Password</h2>
        <ActionForm action={changePassword} reset>
          <Field name="currentPassword" label="Current password" type="password" autoComplete="current-password" />
          <Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters." />
          <Submit className="btn btn-primary justify-self-start" busy="Saving">Change password</Submit>
        </ActionForm>
      </section>
    </div>
  );
}
