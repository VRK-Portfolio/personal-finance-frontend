import { Link } from "react-router";
import "./auth-sidebar.css";

const AuthSideBar = () => {
    return (
        <div className="cmp-auth-sidebar">
            <div className="cmp-auth-sidebar-logo">
                <Link to="/">
                    <img src="/logo-dark.png" alt="Ledger home" className="h-10 w-auto" width="150" height="100" />
                </Link>
            </div>
            <div className="cmp-auth-sidebar-content">
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-300">Clarity starts here</p>
                <h2 className="m-0 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Your money.<br />More perspective.</h2>
                <p className="mt-5 text-sm leading-relaxed text-slate-300">
                    Income, spending and savings - <br /> a clearer picture, one month at a time.
                </p>
            </div>
            <img className="cmp-auth-sidebar-illustration" src="/registration-preview.svg" alt="Register Illustration" width="300" height="200" />
            <div className="cmp-auth-sidebar-footer">
                <p className="text-sm font-semibold">Build a habit of financial clarity</p>
                <p className="mt-2 text-xs text-slate-400">Start with the records. Make room for reflection.</p>
            </div>
        </div>
    );
};

export default AuthSideBar;
