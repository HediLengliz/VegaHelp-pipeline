import {
  TicketIcon,
  ShieldCheckIcon,
  ClipboardDocumentCheckIcon,
  CpuChipIcon,
} from "@heroicons/react/24/solid";

export const statisticsCardsData = [
  {
    color: "blue",
    icon: TicketIcon,
    title: "Total Tickets",
    value: "1,240",
    footer: {
      color: "text-green-500",
      value: "+12%",
      label: "than last month",
    },
  },
  {
    color: "green",
    icon: ShieldCheckIcon,
    title: "Resolved Today",
    value: "45",
    footer: {
      color: "text-green-500",
      value: "+5%",
      label: "than yesterday",
    },
  },
  {
    color: "orange",
    icon: ClipboardDocumentCheckIcon,
    title: "Pending Audits",
    value: "7",
    footer: {
      color: "text-red-500",
      value: "-2",
      label: "since morning",
    },
  },
  {
    color: "red",
    icon: CpuChipIcon,
    title: "System Load",
    value: "24%",
    footer: {
      color: "text-green-500",
      value: "Stable",
      label: "optimal status",
    },
  },
];

export default statisticsCardsData;
