import { Avatar, Button, Card } from "@heroui/react";
import { Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useProfile } from "../../../hooks/profile.hook";
import { extractApiErrorMessage } from "../../../libs/api";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { AppPageSkeleton } from "../../../components/app/app-loading/app-loading";

export function Profile() {
    const { getProfile: profile, isPending, profileError, refetchProfile, isFetching } = useProfile();

    if (isPending) return <AppPageSkeleton variant="profile" />;
    if (profileError) {
        return (
            <div className="flex flex-col items-start gap-3">
                <p role="alert" className="text-danger">{extractApiErrorMessage(profileError)}</p>
                <Button variant="secondary" isDisabled={isFetching} onPress={() => void refetchProfile()}>Retry</Button>
            </div>
        );
    }
    if (!profile) return <p role="alert">Your profile could not be loaded.</p>;

    const initials = profile.fullName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join("").toUpperCase();
    const details = [
        { label: "Full name", value: profile.fullName, Icon: UserRound },
        { label: "Email address", value: profile.email, Icon: Mail },
        { label: "Phone number", value: profile.phoneNumber || "Not provided", Icon: Phone },
    ];

    return (
        <div className="app-page">
            <PageHeader title="My profile" eyebrow="Your account" description="Your personal details and account information." />
            <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
            <Card className="min-w-0">
                <Card.Content className="flex flex-col items-start gap-5 py-3">
                    <Avatar aria-label="Profile initials" className="size-20 shrink-0 bg-blue-50 text-2xl font-semibold text-blue-700 ring-4 ring-blue-50/50 dark:bg-blue-950 dark:text-blue-200 dark:ring-blue-950/50">{initials}</Avatar>
                    <div className="min-w-0">
                        <h2 className="m-0 break-words text-xl font-semibold tracking-tight">{profile.fullName}</h2>
                        <p className="mt-1 break-all text-sm text-gray-600 dark:text-gray-400">{profile.email}</p>
                        <p className="mt-4 border-t border-gray-100 pt-4 text-xs leading-relaxed text-gray-500 dark:border-gray-800 dark:text-gray-400">Personal account &middot; Shared across your workspaces</p>
                    </div>
                </Card.Content>
            </Card>
            <section aria-labelledby="profile-details-heading" className="app-panel">
                <p className="app-eyebrow">Account information</p>
                <h2 id="profile-details-heading" className="app-panel-title">Personal details</h2>
                <p className="app-panel-description">These are the details currently saved to your account.</p>
                <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {details.map(({ label, value, Icon }) => (
                        <div key={label} className="min-w-0">
                            <dt className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400"><Icon size={16} aria-hidden="true" />{label}</dt>
                            <dd className="mt-1 break-words font-medium">{value}</dd>
                        </div>
                    ))}
                    <div className="min-w-0">
                        <dt className="text-sm text-gray-500 dark:text-gray-400">User ID</dt>
                        <dd className="mt-1 break-all font-mono text-sm">{profile.id}</dd>
                    </div>
                </dl>
            </section>
            </div>
            <p role="note" className="flex items-start gap-2 rounded-xl border border-gray-200 bg-white p-4 text-xs leading-relaxed text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
                <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
                This page is read-only. Passwords and authentication credentials are never displayed.
            </p>
        </div>
    );
}
