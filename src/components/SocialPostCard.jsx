export default function SocialPostCard({ post, accentColor }) {
  if (!post) return null;

  // Parse hashtags and style them
  function renderText(text) {
    return text.split(/(#\w+)/g).map((part, i) =>
      part.startsWith('#') ? (
        <span key={i} className="font-semibold" style={{ color: accentColor || '#993556' }}>{part}</span>
      ) : (
        <span key={i}>{part}</span>
      )
    );
  }

  return (
    <div className="rounded-xl border border-charcoal/10 bg-white overflow-hidden mb-8 shadow-sm">
      {/* TikTok-style header bar */}
      <div className="bg-charcoal text-white px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.52a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.34-6.34V8.91a8.26 8.26 0 004.76 1.5V7a4.84 4.84 0 01-1-.31z"/>
          </svg>
          <span className="text-xs font-semibold tracking-wide">Social Media Post</span>
        </div>
        <span className="text-[10px] text-white/50">Viral content alert</span>
      </div>

      <div className="p-5">
        {/* Author row */}
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {post.handle?.charAt(1)?.toUpperCase() || 'K'}
          </div>
          <div>
            <p className="text-sm font-semibold text-charcoal">{post.handle?.split('·')[0]?.trim()}</p>
            <p className="text-xs text-charcoal/40">{post.handle?.split('·')[1]?.trim()}</p>
          </div>
        </div>

        {/* Post content */}
        <div className="bg-charcoal/[0.03] rounded-lg p-4 mb-3 border border-charcoal/5">
          <p className="text-sm text-charcoal/80 leading-relaxed">
            {renderText(post.text)}
          </p>
        </div>

        {/* Engagement stats */}
        <div className="flex items-center gap-4 text-xs text-charcoal/40">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {post.meta?.split('·')[0]?.trim()}
          </span>
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
            </svg>
            {post.meta?.split('·')[1]?.trim()}
          </span>
          <span className="flex items-center gap-1 ml-auto">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {post.meta?.split('·')[2]?.trim()}
          </span>
        </div>

        {/* Still climbing indicator */}
        {post.meta?.includes('climbing') && (
          <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-red-500">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
            </span>
            Engagement accelerating
          </div>
        )}
      </div>
    </div>
  );
}
