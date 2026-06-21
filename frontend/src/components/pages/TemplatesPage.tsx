'use client';

import { ArrowLeft, Check, Loader2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ErrorState } from '@/components/ui/StatusState';
import {
  createMyTemplate,
  getApiErrorMessage,
  getGlobalTemplates,
  getMyTemplates,
  getStoredAccessToken,
  onAuthChanged,
} from '@/lib/api';
import {
  brandFont,
  getTemplateImage,
  storeGlobalTemplates,
  storePersonalTemplates,
  templateOptions,
  type TemplateOption,
  useLanguage,
} from '@/lib/language';
import { cn } from '@/lib/utils';

const copy = {
  zh: {
    back: '返回',
    kicker: '创作模板',
    title: '模板',
    description: '标准模板对所有用户可见；个人上传的模板只会出现在自己的账号里。',
    current: '当前模板',
    choose: '选择模板',
    standard: '标准模板',
    personal: '我的模板',
    upload: '上传个人模板',
    uploadHint: '支持图片文件，上传后会自动设为当前模板。',
    uploadName: '模板名称',
    uploadNamePlaceholder: '例如：春日庭院',
    signInHint: '登录后可以上传并使用自己的个人模板。',
    emptyPersonal: '还没有上传个人模板。',
  },
  en: {
    back: 'Back',
    kicker: 'Creative templates',
    title: 'Templates',
    description:
      'Standard templates are visible to everyone; personal uploads only appear in your own account.',
    current: 'Current template',
    choose: 'Use template',
    standard: 'Standard templates',
    personal: 'My templates',
    upload: 'Upload personal template',
    uploadHint: 'Image files are supported. New uploads become the current template.',
    uploadName: 'Template name',
    uploadNamePlaceholder: 'Example: Spring garden',
    signInHint: 'Sign in to upload and use your own personal templates.',
    emptyPersonal: 'No personal templates uploaded yet.',
  },
};

export function TemplatesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language, setTemplate, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const [hasToken, setHasToken] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [visiblePersonalTemplates, setVisiblePersonalTemplates] = useState<TemplateOption[]>([]);

  useEffect(() => {
    const syncAuthState = () => setHasToken(Boolean(getStoredAccessToken()));

    syncAuthState();
    return onAuthChanged(syncAuthState);
  }, []);

  const personalTemplatesQuery = useQuery({
    queryKey: ['my-templates'],
    queryFn: getMyTemplates,
    enabled: hasToken,
    retry: false,
  });

  const globalTemplatesQuery = useQuery({
    queryKey: ['global-templates'],
    queryFn: getGlobalTemplates,
    refetchInterval: 15 * 1000,
    refetchOnWindowFocus: 'always',
    retry: false,
    staleTime: 0,
  });

  const globalTemplateOptions: TemplateOption[] = useMemo(
    () =>
      globalTemplatesQuery.data?.map((item) => ({
        id: `global:${item.slug}`,
        name: item.name,
        image: item.image,
      })) ?? [],
    [globalTemplatesQuery.data],
  );

  const standardTemplateOptions = useMemo(
    () => [...templateOptions, ...globalTemplateOptions],
    [globalTemplateOptions],
  );

  const personalTemplateOptions: TemplateOption[] = useMemo(
    () =>
      personalTemplatesQuery.data?.map((item) => ({
        id: `user:${item.id}`,
        name: item.name,
        image: item.image,
      })) ?? [],
    [personalTemplatesQuery.data],
  );

  const currentTemplateImage =
    [...standardTemplateOptions, ...visiblePersonalTemplates].find(
      (option) => option.id === template,
    )
      ?.image ?? getTemplateImage(template);

  function toPersonalTemplateOption(item: {
    id: string;
    name: string;
    image: string;
  }): TemplateOption {
    return {
      id: `user:${item.id}`,
      name: item.name,
      image: item.image,
    };
  }

  useEffect(() => {
    if (!globalTemplatesQuery.data) return;
    storeGlobalTemplates(globalTemplateOptions);
  }, [globalTemplateOptions, globalTemplatesQuery.data]);

  useEffect(() => {
    if (!personalTemplatesQuery.data) return;
    setVisiblePersonalTemplates(personalTemplateOptions);
    storePersonalTemplates(personalTemplateOptions);
  }, [personalTemplateOptions, personalTemplatesQuery.data]);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append('image', file);
      body.append('name', templateName.trim() || file.name.replace(/\.[^.]+$/, ''));
      return createMyTemplate(body);
    },
    onSuccess: (item) => {
      const selectedTemplate = toPersonalTemplateOption(item);
      setVisiblePersonalTemplates((currentTemplates) => {
        const nextTemplates = [
          selectedTemplate,
          ...currentTemplates.filter((option) => option.id !== selectedTemplate.id),
        ];
        storePersonalTemplates(nextTemplates);
        return nextTemplates;
      });
      setTemplate(selectedTemplate.id);
      setTemplateName('');
      queryClient.invalidateQueries({ queryKey: ['my-templates'] });
    },
  });

  function uploadTemplate(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    uploadMutation.reset();
    uploadMutation.mutate(file);
  }

  function renderTemplateCard(option: TemplateOption) {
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
              ? 'border-white/12 bg-[#15111f] hover:border-white/32'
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
  }

  return (
    <main
      className={cn(
        'mx-auto min-h-[calc(100vh-5rem)] max-w-[1600px] px-4 py-6 md:px-8 md:py-10 xl:min-w-[1024px]',
        isNight ? 'glint-night-page text-white' : 'text-[#2f2938]',
      )}
      style={{
        backgroundColor: isNight ? '#0f0b17' : undefined,
        backgroundImage: isNight
          ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.98), rgba(18, 13, 27, 0.96))'
          : `linear-gradient(90deg, rgba(251, 249, 253, 0.7), rgba(255, 255, 255, 0.54)), url(${currentTemplateImage})`,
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
          'glint-panel rounded-[8px] p-4 md:p-10',
          isNight ? 'glint-night-menu border-white/12 text-white' : '',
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

        <div className="mt-10">
          <h2
            className={cn(
              'mb-4 text-2xl font-semibold',
              isNight ? 'text-white' : 'text-[#2f2938]',
            )}
          >
            {text.standard}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            {standardTemplateOptions.map((option) => renderTemplateCard(option))}
          </div>
        </div>

        <div className="mt-12">
          <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-6">
            <div>
              <h2
                className={cn(
                  'text-2xl font-semibold',
                  isNight ? 'text-white' : 'text-[#2f2938]',
                )}
              >
                {text.personal}
              </h2>
              <p className={cn('mt-2 text-sm', isNight ? 'text-white/62' : 'text-[#8a8493]')}>
                {hasToken ? text.uploadHint : text.signInHint}
              </p>
            </div>

            {hasToken ? (
              <div className="flex flex-wrap items-center gap-3">
                <label className="sr-only" htmlFor="template-name">
                  {text.uploadName}
                </label>
                <input
                  id="template-name"
                  value={templateName}
                  onChange={(event) => setTemplateName(event.target.value)}
                  placeholder={text.uploadNamePlaceholder}
                  className={cn(
                    'h-11 w-full rounded-full border bg-transparent px-4 text-sm outline-none md:w-56',
                    isNight
                      ? 'border-white/15 text-white placeholder:text-white/40'
                      : 'border-[#ddd4e7] text-[#2f2938] placeholder:text-[#aaa2b5]',
                  )}
                />
                <label
                  className={cn(
                    'inline-flex h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-medium transition',
                    uploadMutation.isPending ? 'cursor-wait opacity-70' : '',
                    isNight
                      ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
                      : 'border-[#d7cbe7] bg-white/76 text-[#5d4d76] hover:border-[#bba8d9]',
                  )}
                >
                  {uploadMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {text.upload}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={uploadMutation.isPending}
                    onChange={(event) => {
                      uploadTemplate(event.currentTarget.files);
                      event.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
            ) : null}
          </div>

          {uploadMutation.isError ? (
            <div className="mb-5">
              <ErrorState
                title="Template upload failed"
                message={getApiErrorMessage(uploadMutation.error)}
              />
            </div>
          ) : null}

          {hasToken && personalTemplatesQuery.isError ? (
            <ErrorState
              title="Templates are unavailable"
              message={getApiErrorMessage(personalTemplatesQuery.error)}
            />
          ) : hasToken && personalTemplatesQuery.isLoading ? (
            <div
              className={cn(
                'flex h-36 items-center justify-center rounded-[8px] border border-dashed text-sm',
                isNight ? 'border-white/18 text-white/68' : 'border-[#d9cdec] text-[#8a8493]',
              )}
            >
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Loading templates
            </div>
          ) : visiblePersonalTemplates.length ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
              {visiblePersonalTemplates.map((option) => renderTemplateCard(option))}
            </div>
          ) : hasToken ? (
            <div
              className={cn(
                'rounded-[8px] border border-dashed p-8 text-center text-sm',
                isNight ? 'border-white/18 text-white/62' : 'border-[#d9cdec] text-[#8a8493]',
              )}
            >
              {text.emptyPersonal}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
