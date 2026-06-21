'use client';

import { Camera, Loader2, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorState } from '@/components/ui/StatusState';
import {
  clearAuthTokens,
  getApiErrorMessage,
  getCurrentUser,
  getStoredAccessToken,
  updateProfile,
} from '@/lib/api';
import { brandFont, getTemplateImage, useLanguage } from '@/lib/language';
import { cn } from '@/lib/utils';

const copy = {
  zh: {
    title: '个人资料',
    description: '更新昵称和个人签名，这些信息会显示在你的个人主页。',
    nickname: '昵称',
    avatar: '头像',
    uploadAvatar: '上传头像',
    avatarSaved: '头像已更新。',
    email: '邮箱',
    signature: '个人签名',
    save: '保存资料',
    saved: '资料已保存。',
    loading: '正在加载个人资料',
    authTitle: '需要登录',
    authMessage: '登录后可以编辑个人资料。',
    goHome: '返回首页',
    nicknamePlaceholder: '输入昵称',
    signaturePlaceholder: '写一句自己的介绍',
  },
  en: {
    title: 'Profile',
    description: 'Update your nickname and signature for your profile page.',
    nickname: 'Nickname',
    avatar: 'Avatar',
    uploadAvatar: 'Upload avatar',
    avatarSaved: 'Avatar updated.',
    email: 'Email',
    signature: 'Signature',
    save: 'Save profile',
    saved: 'Profile saved.',
    loading: 'Loading profile',
    authTitle: 'Sign in required',
    authMessage: 'Sign in to edit your profile.',
    goHome: 'Back home',
    nicknamePlaceholder: 'Enter a nickname',
    signaturePlaceholder: 'Write a short signature',
  },
};

export function ProfileSettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const templateImage = getTemplateImage(template);
  const [hasToken, setHasToken] = useState(false);
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    setHasToken(Boolean(getStoredAccessToken()));
  }, []);

  const currentUserQuery = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
  });

  useEffect(() => {
    if (currentUserQuery.data) {
      setUsername(currentUserQuery.data.username);
      setBio(currentUserQuery.data.bio ?? '');
    }
  }, [currentUserQuery.data]);

  useEffect(() => {
    if (currentUserQuery.isError) {
      clearAuthTokens();
      setHasToken(false);
      queryClient.removeQueries({ queryKey: ['current-user'] });
    }
  }, [currentUserQuery.isError, queryClient]);

  const profileMutation = useMutation({
    mutationFn: () =>
      updateProfile({
        username: username.trim(),
        bio: bio.trim(),
      }),
    onSuccess: (user) => {
      setSavedMessage(text.saved);
      queryClient.setQueryData(['current-user'], user);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      router.push('/');
    },
  });

  const avatarMutation = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append('avatar', file);
      return updateProfile(body);
    },
    onSuccess: (user) => {
      setSavedMessage(text.avatarSaved);
      queryClient.setQueryData(['current-user'], user);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
    },
  });

  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavedMessage(null);
    profileMutation.reset();
    profileMutation.mutate();
  }

  function uploadAvatar(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    setSavedMessage(null);
    avatarMutation.reset();
    avatarMutation.mutate(file);
  }

  return (
    <main
      className={cn(
        'min-h-[calc(100vh-5rem)] px-4 py-6 md:px-8 md:py-10',
        isNight ? 'glint-night-page text-white' : '',
      )}
      style={{
        backgroundColor: isNight ? '#0f0b17' : undefined,
        backgroundImage: isNight
          ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.98), rgba(18, 13, 27, 0.96))'
          : `linear-gradient(90deg, rgba(251, 249, 253, 0.76), rgba(255, 255, 255, 0.58)), url(${templateImage})`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        fontFamily: language === 'zh' ? brandFont : undefined,
      }}
    >
      <section
        className={cn(
          'glint-panel mx-auto max-w-[1180px] rounded-[8px] p-4 md:p-8 xl:min-w-[1024px]',
          isNight ? 'border-white/12 bg-[#15111f]/72' : '',
        )}
      >
        {!hasToken || currentUserQuery.isError ? (
          <div className="py-10 text-center">
            <h1 className={cn('text-3xl font-semibold', isNight ? 'text-white' : 'text-[#2f2938]')}>
              {text.authTitle}
            </h1>
            <p className={cn('mt-3 text-sm', isNight ? 'text-white/70' : 'text-[#746f7d]')}>
              {text.authMessage}
            </p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="mt-6 h-11 rounded-full bg-[#7d5cc6] px-6 text-sm font-semibold text-white"
            >
              {text.goHome}
            </button>
          </div>
        ) : currentUserQuery.isLoading ? (
          <div className="flex min-h-56 items-center justify-center text-sm text-[#746f7d]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            {text.loading}
          </div>
        ) : currentUserQuery.data ? (
          <>
            <div className="flex items-center gap-5">
              <Avatar
                alt={currentUserQuery.data.username}
                src={currentUserQuery.data.avatar}
                size="lg"
                className={isNight ? 'ring-white/20' : ''}
              />
              <div>
                <h1
                  className={cn(
                    'text-4xl font-semibold tracking-normal',
                    isNight ? 'text-white' : 'text-[#2f2938]',
                  )}
                >
                  {text.title}
                </h1>
                <p className={cn('mt-2 max-w-xl text-sm leading-6', isNight ? 'text-white/70' : 'text-[#746f7d]')}>
                  {text.description}
                </p>
                <label
                  className={cn(
                    'mt-4 inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-xs font-medium transition',
                    isNight
                      ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
                      : 'border-[#d7cbe7] bg-white/70 text-[#5d4d76] hover:border-[#bba8d9]',
                  )}
                >
                  {avatarMutation.isPending ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {text.uploadAvatar}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      uploadAvatar(event.currentTarget.files);
                      event.currentTarget.value = '';
                    }}
                    disabled={avatarMutation.isPending}
                    aria-label={text.avatar}
                  />
                </label>
              </div>
            </div>

            <form onSubmit={submitProfile} className="mt-8 max-w-2xl space-y-5">
              <label className="block">
                <span className={cn('mb-2 block text-sm font-medium', isNight ? 'text-white/78' : 'text-[#514164]')}>
                  {text.nickname}
                </span>
                <input
                  value={username}
                  onChange={(event) => {
                    setSavedMessage(null);
                    setUsername(event.target.value.slice(0, 150));
                  }}
                  className="h-12 w-full rounded-[8px] border border-[#ddd4e7] bg-white/80 px-4 text-sm text-[#2f2938] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                  placeholder={text.nicknamePlaceholder}
                  required
                />
              </label>

              <label className="block">
                <span className={cn('mb-2 block text-sm font-medium', isNight ? 'text-white/78' : 'text-[#514164]')}>
                  {text.email}
                </span>
                <input
                  value={currentUserQuery.data.email}
                  className="h-12 w-full rounded-[8px] border border-[#ddd4e7] bg-white/55 px-4 text-sm text-[#7c7488] outline-none"
                  readOnly
                />
              </label>

              <label className="block">
                <span className={cn('mb-2 block text-sm font-medium', isNight ? 'text-white/78' : 'text-[#514164]')}>
                  {text.signature}
                </span>
                <textarea
                  value={bio}
                  onChange={(event) => {
                    setSavedMessage(null);
                    setBio(event.target.value.slice(0, 500));
                  }}
                  rows={6}
                  className="w-full resize-none rounded-[8px] border border-[#ddd4e7] bg-white/80 p-4 text-sm leading-6 text-[#2f2938] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                  placeholder={text.signaturePlaceholder}
                />
              </label>

              {profileMutation.isError ? (
                <ErrorState
                  title="Profile could not be saved"
                  message={getApiErrorMessage(profileMutation.error)}
                />
              ) : null}

              {avatarMutation.isError ? (
                <ErrorState
                  title="Avatar could not be uploaded"
                  message={getApiErrorMessage(avatarMutation.error)}
                />
              ) : null}

              {savedMessage ? (
                <div className="rounded-[8px] border border-[#dcebdc] bg-[#f7fff8] px-4 py-3 text-sm text-[#4f7a58]">
                  {savedMessage}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={!username.trim() || profileMutation.isPending}
                className="inline-flex h-11 items-center rounded-full bg-[#7d5cc6] px-6 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {profileMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                {text.save}
              </button>
            </form>
          </>
        ) : null}
      </section>
    </main>
  );
}
