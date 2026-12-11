import type { ReactNode } from "react";

type PageHeaderProps = {
    title: string;
    description: ReactNode;
    eyebrow: string;
    actions?: ReactNode;
};

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
    return (
        <header className="app-page-header">
            <div className="min-w-0">
                <p className="app-eyebrow">{eyebrow}</p>
                <h1 className="app-page-title">{title}</h1>
            </div>
            <div className="app-page-description">{description}</div>
            {actions && <div className="app-page-actions">{actions}</div>}
        </header>
    );
}
