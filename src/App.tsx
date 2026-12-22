import { useAppRoute } from "@/lib/router";
import { CuttingHomePage } from "@/pages/CuttingHomePage";
import { CuttingIssuedVoucherPage } from "@/pages/CuttingIssuedVoucherPage";
import { CuttingJobOrderPage } from "@/pages/CuttingJobOrderPage";
import { ViewJobsPage } from "@/pages/ViewJobsPage";

export default function App() {
  const { pathname } = useAppRoute();

  switch (pathname) {
    case "/create":
      return <CuttingJobOrderPage />;
    case "/jobs":
      return <ViewJobsPage />;
    case "/voucher":
      return <CuttingIssuedVoucherPage />;
    default:
      return <CuttingHomePage />;
  }
}
