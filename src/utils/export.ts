function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function captureNode(
  node: HTMLElement,
  background: string,
): Promise<HTMLCanvasElement> {
  const html2canvas = (await import('html2canvas')).default;
  return html2canvas(node, {
    backgroundColor: background,
    scale: Math.min(2, window.devicePixelRatio || 1.5),
    useCORS: true,
    allowTaint: false,
    logging: false,
    ignoreElements: (element) => element instanceof HTMLElement && element.dataset.exportIgnore === 'true',
  });
}

export async function exportNodeAsPng(
  node: HTMLElement,
  filename: string,
): Promise<void> {
  const canvas = await captureNode(node, '#ffffff');
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((value) => resolve(value), 'image/png'),
  );
  if (!blob) throw new Error('Could not render the image. Try again.');
  downloadBlob(blob, filename);
}

export async function exportNodeAsPdf(
  node: HTMLElement,
  filename: string,
): Promise<void> {
  const canvas = await captureNode(node, '#ffffff');
  const { jsPDF } = await import('jspdf');
  const image = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: canvas.width >= canvas.height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 28;
  const maxWidth = pageWidth - margin * 2;
  const ratio = canvas.height / canvas.width;
  let renderWidth = maxWidth;
  let renderHeight = renderWidth * ratio;
  if (renderHeight > pageHeight - margin * 2) {
    renderHeight = pageHeight - margin * 2;
    renderWidth = renderHeight / ratio;
  }
  const x = (pageWidth - renderWidth) / 2;
  pdf.addImage(image, 'PNG', x, margin, renderWidth, renderHeight, undefined, 'FAST');
  pdf.save(filename);
}

export function printPage(): void {
  window.print();
}
