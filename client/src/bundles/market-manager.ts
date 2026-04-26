import MarketSelect from "@/pages/market-manager/MarketSelect";
import MarketManagerDashboard from "@/pages/market-manager/Dashboard";
import SiteChecklist from "@/pages/market-manager/SiteChecklist";
import SiteDiary from "@/pages/market-manager/SiteDiary";
import MMStallMap from "@/pages/market-manager/StallMap";
import QuickComms from "@/pages/market-manager/QuickComms";
import DailySummary from "@/pages/market-manager/DailySummary";
import EmergencyProcedures from "@/pages/market-manager/EmergencyProcedures";
import TraderChecks from "@/pages/market-manager/TraderChecks";
import TraderCheckForm from "@/pages/market-manager/TraderCheckForm";
import IssuesDashboard from "@/pages/market-manager/IssuesDashboard";
import MMDocuments from "@/pages/market-manager/Documents";
import MMEquipment from "@/pages/market-manager/Equipment";
import MMTraderProfile from "@/pages/market-manager/MMTraderProfile";
import MarketManagerStaffProfile from "@/pages/market-manager/MarketManagerStaffProfile";
// StaffMyProfile is shared by organisers and market managers, but lives in
// the market-manager bundle because MM is the lower-permission role.
// Organisers inherit it by also downloading the MM bundle.
import StaffMyProfile from "@/pages/StaffMyProfile";

export {
  MarketSelect,
  MarketManagerDashboard,
  SiteChecklist,
  SiteDiary,
  MMStallMap,
  QuickComms,
  DailySummary,
  EmergencyProcedures,
  TraderChecks,
  TraderCheckForm,
  IssuesDashboard,
  MMDocuments,
  MMEquipment,
  MMTraderProfile,
  MarketManagerStaffProfile,
  StaffMyProfile,
};
