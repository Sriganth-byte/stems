import React from 'react';

const PageHeader = ({ title, subtitle, description, children }) => {
  return (
    <div className="mb-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
          {(subtitle || description) && (
            <p className="mt-1 text-sm text-muted-foreground">
              {subtitle || description}
            </p>
          )}
        </div>
        {children && <div className="flex items-center gap-3">{children}</div>}
      </div>
    </div>
  );
};

export default PageHeader;
