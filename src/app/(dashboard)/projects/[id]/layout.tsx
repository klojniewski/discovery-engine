import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { getProject } from "@/actions/projects";

/**
 * Names the browser tab after the project, so several open projects stay
 * tellable apart. Tab pages set their own short title (e.g. "Analysis") and
 * the template folds the client name in behind it.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const project = await getProject(id);
  const client = project?.clientName ?? "Project";

  return {
    title: {
      default: client,
      template: `%s · ${client}`,
    },
  };
}

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>

      <ProjectTabs projectId={id} />

      {children}
    </div>
  );
}
