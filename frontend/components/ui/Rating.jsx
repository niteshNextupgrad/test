import { Star } from 'lucide-react';

export default function Rating({ value, reviews, size = 'w-3.5 h-3.5' }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex" aria-label={`Rated ${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${size} ${i <= Math.round(value) ? 'fill-gold text-gold' : 'fill-line text-line'}`}
          />
        ))}
      </div>
      {reviews !== undefined && <span className="text-xs text-ink-mute">({reviews})</span>}
    </div>
  );
}
