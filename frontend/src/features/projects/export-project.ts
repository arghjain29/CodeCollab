import type { FileEntry, FileSnapshot, Project } from '@codecollab/shared';
import { strToU8, zipSync } from 'fflate';
import { api } from '@/lib/api';
import { fetchSnapshot } from '../workspace/files-api';
import { useMutation } from '@tanstack/react-query';
import { toastError } from './api';

/** Zip a project's files. Folders are added too, so empty ones survive. */
export function buildZip(entries: FileEntry[], files: FileSnapshot[]) {
  const contents: Record<string, Uint8Array> = {};
  entries.forEach((entry) => {
    if (entry.kind === 'folder') {
      contents[`${entry.path}/`] = new Uint8Array();
    }
  });
  files.forEach((file) => {
    contents[file.path] = strToU8(file.content);
  });

  return zipSync(contents);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportProject(project: Pick<Project, 'id' | 'slug'>) {
  const [entries, files] = await Promise.all([
    api<FileEntry[]>(`/projects/${project.id}/files`),
    fetchSnapshot(project.id),
  ]);
  const zip = buildZip(entries, files);
  const blob = new Blob([zip], { type: 'application/zip' });
  downloadBlob(blob, `${project.slug}.zip`);
}

export function useExportProject() {
  return useMutation({
    mutationFn: exportProject,
    onError: (error) => {
      toastError(error);
    },
  });
}
