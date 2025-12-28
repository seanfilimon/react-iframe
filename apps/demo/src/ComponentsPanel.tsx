import React from 'react';

interface ComponentItem {
  id: string;
  label: string;
  icon: string;
  tagName: string;
  defaultContent?: string;
}

const COMPONENTS: ComponentItem[] = [
  { id: 'container', label: 'Container', icon: '📦', tagName: 'div' },
  { id: 'heading', label: 'Heading', icon: 'H', tagName: 'h2', defaultContent: 'Heading' },
  { id: 'text', label: 'Text', icon: '📝', tagName: 'p', defaultContent: 'Lorem ipsum dolor sit amet.' },
  { id: 'button', label: 'Button', icon: '🔘', tagName: 'button', defaultContent: 'Click Me' },
  { id: 'image', label: 'Image', icon: '🖼️', tagName: 'img' },
  { id: 'link', label: 'Link', icon: '🔗', tagName: 'a', defaultContent: 'Link Text' },
];

export const ComponentsPanel = () => {
  const handleDragStart = (e: React.DragEvent, component: ComponentItem) => {
    e.dataTransfer.setData('application/react-iframe-component', JSON.stringify(component));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#fdfdfd' }}>
      <div style={{
        padding: '12px',
        borderBottom: '1px solid #eee',
        fontWeight: 'bold',
        fontSize: '14px',
        color: '#333',
        background: '#fff'
      }}>
        Components
      </div>

      <div style={{ padding: '12px', overflowY: 'auto', flex: 1 }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '10px'
        }}>
          {COMPONENTS.map((comp) => (
            <div
              key={comp.id}
              draggable
              onDragStart={(e) => handleDragStart(e, comp)}
              style={{
                border: '1px solid #e0e0e0',
                borderRadius: '6px',
                padding: '16px 8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'grab',
                backgroundColor: '#fff',
                transition: 'all 0.2s ease',
                gap: '8px',
                userSelect: 'none'
              }}
              onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#1890ff';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(24, 144, 255, 0.15)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e0e0e0';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.transform = 'none';
              }}
            >
              <div style={{ fontSize: '24px', lineHeight: 1 }}>{comp.icon}</div>
              <div style={{ fontSize: '12px', color: '#555', fontWeight: 500 }}>{comp.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
