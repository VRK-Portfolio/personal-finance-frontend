import { Skeleton } from "@heroui/react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

export type AppSkeletonVariant = "dashboard" | "finance" | "recurring" | "workspace" | "members" | "profile";

const loadingLabels: Record<AppSkeletonVariant, string> = {
    dashboard: "Loading financial overview",
    finance: "Loading financial records",
    recurring: "Loading recurring contributions",
    workspace: "Loading workspace settings",
    members: "Loading workspace members",
    profile: "Loading your profile",
};

function getAppSkeletonVariant(pathname: string): AppSkeletonVariant {
    switch (pathname.replace(/\/+$/, "").split("/").pop()) {
        case "income":
        case "expenses":
        case "savings": return "finance";
        case "recurring": return "recurring";
        case "workspaces": return "workspace";
        case "members": return "members";
        case "profile": return "profile";
        default: return "dashboard";
    }
}

export function Shimmer({ className = "" }: { className?: string }) {
    return <Skeleton aria-hidden="true" animationType="shimmer"
        className={`rounded-lg motion-reduce:before:animate-none motion-reduce:after:animate-none ${className}`} />;
}

function LoadingRegion({ label, children }: { label: string; children: ReactNode }) {
    return <div role="status" aria-busy="true" className="w-full min-w-0">
        <span className="sr-only">{label}</span>
        <div aria-hidden="true" className="flex min-w-0 flex-col gap-4 sm:gap-6">{children}</div>
    </div>;
}

function Heading({ hasAction }: { hasAction: boolean }) {
    return <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-3">
            <Shimmer className="h-3 w-28" />
            <Shimmer className="h-8 w-4/5 max-w-sm" />
            <Shimmer className="h-4 w-full max-w-lg" />
        </div>
        {hasAction && <Shimmer className="h-11 w-24 sm:w-36" />}
    </div>;
}

function Toolbar() {
    return <div className="app-toolbar flex flex-wrap items-center gap-3">
        <Shimmer className="h-9 w-40" /><Shimmer className="h-9 w-28" />
        <Shimmer className="h-3 w-full max-w-xl" />
    </div>;
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <div className={`app-panel flex flex-col gap-4 ${className}`}>{children}</div>;
}

function Summary({ count = 3 }: { count?: number }) {
    return <div className={`grid grid-cols-2 gap-3 ${count === 4 ? "xl:grid-cols-4" : "sm:grid-cols-3"}`}>
        {Array.from({ length: count }, (_, index) => <div key={index} className="app-stat space-y-4">
            <Shimmer className="h-3 w-3/4" /><Shimmer className="h-7 w-4/5" />
            <Shimmer className="h-3 w-full" />
        </div>)}
    </div>;
}

function Records({ count = 3 }: { count?: number }) {
    return <Panel>
        <Shimmer className="h-5 w-40" />
        <Shimmer className="h-10 w-full max-w-sm" />
        <div>{Array.from({ length: count }, (_, index) => <div key={index} className="app-list-row flex items-center gap-3">
            <Shimmer className="size-10 shrink-0" />
            <div className="min-w-0 flex-1 space-y-3">
                <Shimmer className="h-4 w-3/5" /><Shimmer className="h-3 w-4/5" />
            </div>
            <Shimmer className="h-5 w-16 shrink-0 sm:w-24" />
        </div>)}</div>
    </Panel>;
}

function AllotmentCards() {
    return <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3">
        {Array.from({ length: 3 }, (_, index) => <div key={index} className="min-w-0 space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <Shimmer className="h-4 w-3/4" /><Shimmer className="h-3 w-1/2" />
            <Shimmer className="h-3 w-28" /><Shimmer className="h-7 w-3/5" />
            <Shimmer className="h-6 w-24 rounded-full" />
            <div className="grid grid-cols-2 gap-3"><Shimmer className="h-9" /><Shimmer className="h-9" /></div>
            <Shimmer className="h-9 w-full" /><Shimmer className="h-3 w-4/5" />
        </div>)}
    </div>;
}

export function RecurringAllotmentsSkeleton() {
    return <LoadingRegion label="Loading recurring allotments and actuals">
        <div data-skeleton-section="recurring-allotments" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2"><Shimmer className="h-5 w-52" /><Shimmer className="h-3 w-40" /></div>
                <Shimmer className="h-11 w-36" />
            </div>
            <AllotmentCards />
        </div>
    </LoadingRegion>;
}

function FormFields({ count = 6 }: { count?: number }) {
    return <div className={`grid grid-cols-1 gap-5 ${count === 1 ? "" : "sm:grid-cols-2"}`}>
        {Array.from({ length: count }, (_, index) => <div key={index} className="space-y-2">
            <Shimmer className="h-3 w-28" /><Shimmer className="h-11 w-full" />
        </div>)}
    </div>;
}

function Allocation() {
    return <Panel>
        <Shimmer className="h-5 w-48" /><Shimmer className="h-3 w-4/5" />
        <Shimmer className="h-10 w-full" />
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-3 py-2">
            <div className="flex justify-between gap-4"><Shimmer className="h-4 w-28" /><Shimmer className="h-4 w-20" /></div>
            <Shimmer className="h-2 w-full rounded-full" />
        </div>)}
    </Panel>;
}

function DashboardShape() {
    return <>
        <Toolbar />
        <div className="grid gap-6 rounded-2xl bg-blue-700 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="space-y-5"><Shimmer className="h-3 w-36" /><Shimmer className="h-12 w-3/4" /><Shimmer className="h-4 w-4/5" /></div>
            <div className="grid grid-cols-2 gap-4"><Shimmer className="h-24" /><Shimmer className="h-24" /></div>
        </div>
        <Summary count={4} />
        <div className="grid gap-5 xl:grid-cols-2">
            <Panel><Shimmer className="h-5 w-44" /><Shimmer className="h-64 w-full" /></Panel>
            <Panel><Shimmer className="h-5 w-44" /><Shimmer className="mx-auto size-48 rounded-full" /><Shimmer className="h-4 w-3/4" /></Panel>
        </div>
        <Records />
    </>;
}

function PageShape({ variant }: { variant: AppSkeletonVariant }) {
    switch (variant) {
        case "dashboard": return <DashboardShape />;
        case "finance": return <>
            <Toolbar /><Summary />
            <div className="order-1 sm:order-none"><Allocation /></div>
            <Records />
        </>;
        case "recurring": return <>
            <div className="app-notice"><Shimmer className="h-4 w-56" /></div>
            <Panel><Toolbar /><AllotmentCards /></Panel>
            <Panel><Shimmer className="h-5 w-44" /><Toolbar /><AllotmentCards /></Panel>
        </>;
        case "workspace": return <div className="grid items-start gap-5 xl:grid-cols-2">
            <Panel><Shimmer className="h-5 w-44" /><Shimmer className="h-3 w-4/5" /><FormFields />
                <Shimmer className="h-11 w-36 self-end" /></Panel>
            <Allocation />
        </div>;
        case "members": return <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <Panel><Shimmer className="size-10" /><Shimmer className="h-5 w-40" /><Shimmer className="h-12 w-full" />
                <FormFields count={1} /><Shimmer className="h-11 w-32" /></Panel>
            <Records />
        </div>;
        case "profile": return <>
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
                <Panel><Shimmer className="size-20 rounded-full" /><Shimmer className="h-6 w-3/4" />
                    <Shimmer className="h-4 w-full" /><Shimmer className="mt-4 h-10 w-full" /></Panel>
                <Panel><Shimmer className="h-5 w-40" /><Shimmer className="h-3 w-4/5" />
                    <div className="mt-2 grid grid-cols-1 gap-6 sm:grid-cols-2">
                        {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-3">
                            <Shimmer className="h-4 w-28" /><Shimmer className="h-5 w-full" />
                        </div>)}
                    </div>
                </Panel>
            </div>
            <Shimmer className="h-14 w-full" />
        </>;
    }
}

export function AppPageSkeleton({ variant }: { variant: AppSkeletonVariant }) {
    return <div className="app-page" data-skeleton-page={variant}>
        <LoadingRegion label={loadingLabels[variant]}>
            <Heading hasAction={variant !== "profile" && variant !== "members"} /><PageShape variant={variant} />
        </LoadingRegion>
    </div>;
}

export function AppSidebarSkeleton() {
    return <div className="pg-app-sidebar" aria-hidden="true">
        <div className="flex flex-col gap-5 p-5"><Shimmer className="h-8 w-full" />
            {Array.from({ length: 8 }, (_, index) => <Shimmer key={index} className="h-10 w-full" />)}
        </div>
    </div>;
}

export function AppRouteSkeleton() {
    const { pathname } = useLocation();
    return <AppPageSkeleton variant={getAppSkeletonVariant(pathname)} />;
}

export function AppLoadingLayout() {
    return <div className="pg-app">
        <header className="cmp-admin-header" aria-hidden="true">
            <div className="container"><Shimmer className="h-9 w-28" />
                <div className="flex items-center gap-4"><Shimmer className="h-10 w-36" /><Shimmer className="size-9 rounded-full" /></div>
            </div>
        </header>
        <div className="pg-app-content">
            <AppSidebarSkeleton />
            <main className="pg-app-main pg-app-main--with-mobile-nav">
                <AppRouteSkeleton />
            </main>
        </div>
    </div>;
}
