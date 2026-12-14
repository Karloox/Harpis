import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/ws-link";
import { ProjectMenu, ProjectTabs, Reactivate } from "@/components/tasks/project-controls";
import { getProject } from "./get-project";

export const metadata: Metadata = { title: { default: "Projeto", template: "%s · Harpis" } };

export default async function ProjectLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { project, role } = await getProject((await params).id);
  return (
    <>
      {project.archived_at && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-alt px-4 py-2 text-muted">
          Projeto arquivado · somente leitura
          {role === "owner" && <Reactivate projectId={project.id} />}
        </div>
      )}
      <header className="page-header mb-2">
        <h1 className="page-title min-w-0 break-words">{project.name}</h1>
        <ProjectMenu project={project} isOwner={role === "owner"} />
        {!project.archived_at && (
          <Link href={`/reunioes?novo=1&projeto=${project.id}`} className="btn-primary">
            <Plus size={16} aria-hidden /> Nova reunião
          </Link>
        )}
      </header>
      <ProjectTabs projectId={project.id} />
      {children}
    </>
  );
}
