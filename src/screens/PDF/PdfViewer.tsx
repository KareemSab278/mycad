import { createElement } from 'react';

type PdfViewerProps = {
  uri: string;
  indicatorColor?: string;
  onError?: (error: Error) => void;
};

const PdfViewer = ({ uri }: PdfViewerProps) =>
  createElement('iframe', {
    src: uri,
    title: 'PDF document',
    style: { border: 'none', height: '100%', width: '100%' },
  });

export default PdfViewer;
