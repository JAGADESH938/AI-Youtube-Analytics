"use client";

import React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
} from "@/components/ui/sidebar";
import {
  BookType,
  ChartNoAxesColumn,
  FileText,
  GalleryThumbnails,
  Gauge,
  Home,
  ImageIcon,
  Lightbulb,
  Settings2Icon,
  User2,
  Video,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  {
    title: "Home",
    url: "/dashboard",
    icon: Home,
  },
  {
    title: "Thumbnail Generator",
    url: "/ai-thumbnail-generator",
    icon: ImageIcon,
  },
  {
    title: "Thumbnail Search",
    url: "/thumbnail-search",
    icon: GalleryThumbnails,
  },
  {
    title: "Keywords",
    url: "/trending-keywords",
    icon: BookType,
  },
  {
    title: "Optimize",
    url: "/optimize-video",
    icon: ChartNoAxesColumn,
  },
  {
    title: "Outlier",
    url: "/outlier",
    icon: Gauge,
  },
  {
    title: "AI Content Generator",
    url: "/ai-content-generator",
    icon: Lightbulb,
  },
  {
    title: "Weekly Report Generator",
    url: "/report-generate",
    icon: FileText,
  },
  {
    title: "Script Generator",
    url: "/video-script",
    icon: Video,
  },
  {
    title: "Billing",
    url: "/billing",
    icon: Settings2Icon,
  },
  {
    title: "Profile",
    url: "/profile",
    icon: User2,
  },
];

export function AppSidebar() {
  const path = usePathname();
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="p-4">
          <Image
            src="/logo.svg"
            alt="logo"
            width={400}
            height={400}
            className="w-full"
          />
          <h2 className="text-sm text-gray-400 text-center">Build Awesome</h2>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <Link
                  href={item.url}
                  key={item.url}
                  className={`p-2 text-lg flex gap-2 items-center hover:bg-gray-100 rounded-lg ${
                    path.includes(item.url) ? "bg-gray-200" : ""
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.title}</span>
                </Link>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <h2 className="p-2 text-gray-400 text-sm">
          Copyright @SHAIKSHAVALI MULLA
        </h2>
      </SidebarFooter>
    </Sidebar>
  );
}
