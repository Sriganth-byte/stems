import { twMerge } from 'tailwind-merge';

const Card = ({ children, className = '', padding = 'p-6', interactive = false }) => {
  return (
    <div
      className={twMerge(
        'rounded-lg border border-border/80 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.05)]',
        'transition-colors duration-200',
        interactive && 'hover:border-primary/30 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)]',
        padding,
        className
      )}
    >
      {children}
    </div>
  );
};

export default Card;
