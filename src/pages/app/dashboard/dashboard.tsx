import { toast } from "@heroui/react/toast";
import { DashboardFinance } from "../../../components/app/dashboard-finance/dashboard-finance";
import { useProfile } from "../../../hooks/profile.hook";
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { BadgeCheck } from "lucide-react";

export function Dashboard() {
  const { getProfile } = useProfile();
  const location = useLocation();
  const navigate = useNavigate();
  const toastShown = useRef(false);

  useEffect(() => {
    if (getProfile && !toastShown.current && location.state?.loginSuccess) {
      toastShown.current = true;
      const loginToast = toast("Login Successful", {
        description: `Welcome back, ${getProfile?.fullName}! Let’s set up your first audit and log your income and expenses`,
        variant: "success",
        indicator: <BadgeCheck />,

        timeout: 5000,
        actionProps: {
          onClick: () => {
            toast.close(loginToast);
          }
        },
      });

      toastShown.current = true;
      navigate({
        pathname: location.pathname,
        search: location.search,
        hash: location.hash
      }, {
        replace: true,
        state: {
          ...location.state,
          loginSuccess: false
        }
      })
    }
  }, [getProfile, location, navigate])


  return <DashboardFinance />;
}