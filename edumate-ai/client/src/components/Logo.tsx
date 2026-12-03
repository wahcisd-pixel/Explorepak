import { GraduationCap, Sparkles } from 'lucide-react';

export function Logo({
  size = 'md',
  onClick,
}: {
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}) {
  const iconBox =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : size === 'lg'
      ? 'w-11 h-11 rounded-2xl'
      : 'w-9 h-9 rounded-xl';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 text-left ${
        onClick ? 'cursor-pointer group' : ''
      }`}
    >
      <span
        className={`${iconBox} relative inline-flex items-center justify-center bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white shadow-md shadow-violet-600/25`}
      >
        <GraduationCap className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
        <Sparkles className="w-2.5 h-2.5 text-violet-200 absolute -top-0.5 -right-0.5" />
      </span>
      <span className="leading-none">
        <span
          className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${textClass}`}
        >
          EduMate{' '}
          <span className="bg-gradient-to-r from-violet-600 to-purple-500 bg-clip-text text-transparent">
            AI
          </span>
        </span>
      </span>
    </Wrapper>
  );
}
