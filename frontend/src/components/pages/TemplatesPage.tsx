'use client';

import { ArrowLeft, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  brandFont,
  getTemplateImage,
  templateOptions,
  useLanguage,
} from '@/lib/language';
import { cn } from '@/lib/utils';

const copy = {
  zh: {
    back: '返回',
    kicker: '创作模板',
    title: '模板',
    description: '选择一个默认底图，主页和创作平台会一起使用它。',
    current: '当前模板',
    choose: '选择模板',
  },
  en: {
    back: 'Back',
    kicker: 'Creative templates',
    title: 'Templates',
    description: 'Choose the default background for the home feed and composer.',
    current: 'Current template',
    choose: 'Use template',
  },
};

export function TemplatesPage() {
  const router = useRouter();
  const { language, setTemplate, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const currentTemplateImage = getTemplateImage(template);

  return (
    <main
      className={cn(
        'mx-auto min-h-[calc(100vh-5rem)] min-w-[1024px] max-w-[1600px] px-8 py-10',
        isNight ? 'text-white' : 'text-[#2f2938]',
      )}
      style={{
        backgroundImage: `${
          isNight
            ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.94), rgba(24, 18, 35, 0.86))'
            : 'linear-gradient(90deg, rgba(251, 249, 253, 0.7), rgba(255, 255, 255, 0.54))'
        }, url(${currentTemplateImage})`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        fontFamily: language === 'zh' ? brandFont : undefined,
      }}
    >
      <button
        type="button"
        onClick={() => router.back()}
        className={cn(
          'mb-8 inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition',
          isNight
            ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
            : 'border-[#d7cbe7] bg-white/76 text-[#5d4d76] hover:border-[#bba8d9]',
        )}
      >
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
        {text.back}
      </button>

      <section
        className={cn(
          'glint-panel rounded-[8px] p-10',
          isNight ? 'border-white/12 bg-[#15111f]/72' : '',
        )}
      >
        <p
          className={cn(
            'text-sm font-medium uppercase tracking-[0.18em]',
            isNight ? 'text-white/62' : 'text-[#9b8ab9]',
          )}
        >
          {text.kicker}
        </p>
        <h1
          className={cn(
            'mt-3 text-5xl font-semibold tracking-normal',
            isNight ? 'text-white' : 'text-[#2f2938]',
          )}
          style={language === 'zh' ? { fontFamily: brandFont } : undefined}
        >
          {text.title}
        </h1>
        <p
          className={cn(
            'mt-4 max-w-2xl text-base leading-7',
            isNight ? 'text-white/72' : 'text-[#746f7d]',
          )}
        >
          {text.description}
        </p>

        <div className="mt-10 grid grid-cols-2 gap-6">
          {templateOptions.map((option) => {
            const selected = option.id === template;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTemplate(option.id)}
                className={cn(
                  'group overflow-hidden rounded-[8px] border text-left shadow-sm transition hover:-translate-y-0.5',
                  selected
                    ? 'border-[#9f7ed2] ring-2 ring-[#decff4]'
                    : isNight
                      ? 'border-white/12 bg-white/8 hover:border-white/32'
                      : 'border-[#e5ddec] bg-white/70 hover:border-[#bba8d9]',
                )}
              >
                <div className="relative h-[360px] overflow-hidden">
                  <img
                    src={option.image}
                    alt={option.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div
                    className={cn(
                      'absolute inset-0',
                      isNight
                        ? 'bg-gradient-to-t from-[#15111f]/66 to-transparent'
                        : 'bg-gradient-to-t from-white/46 to-transparent',
                    )}
                  />
                  {selected ? (
                    <span className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#7d5cc6] text-white shadow-sm">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center justify-between p-5">
                  <div>
                    <h2
                      className={cn(
                        'text-2xl font-semibold',
                        isNight ? 'text-white' : 'text-[#2f2938]',
                      )}
                    >
                      {option.name}
                    </h2>
                    <p
                      className={cn(
                        'mt-1 text-sm',
                        isNight ? 'text-white/62' : 'text-[#8a8493]',
                      )}
                    >
                      {selected ? text.current : text.choose}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
