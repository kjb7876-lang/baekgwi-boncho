const iconPaths = {
atlas:'<path d="m2.5 5.5 6-2.5L16 6l5.5-2v15L16 21l-7.5-3-6 2.5zm6-2.5v14.8M16 6v15"/><path d="m4.4 13.4 2-3m4.5 1.5 2 1.3m4.2-1.7 2.2-3" stroke-dasharray="1.3 1.4"/>',
coin:'<circle cx="12" cy="12" r="8.3"/><circle cx="12" cy="12" r="6.2" opacity=".55"/><path d="M10 10h4v4h-4z"/>',
pause:'<path d="M8 5v14m8-14v14" stroke-width="2.8"/>',play:'<path d="m8 5 10 7-10 7z"/>',
settings:'<path d="m10 3-.8 2.4-2 .9-2.4-.6-2 3.4 1.7 1.8v2.3l-1.7 1.8 2 3.4 2.4-.6 2 .9.8 2.4h4l.8-2.4 2-.9 2.4.6 2-3.4-1.7-1.8v-2.3l1.7-1.8-2-3.4-2.4.6-2-.9L14 3z"/><circle cx="12" cy="12" r="3"/>',
gate:'<path d="m2 8 4-.8L12 3l6 4.2 4 .8-2 2H4zM5 11v8m14-8v8M3 20h18M9 19v-7h6v7m-3-7v7"/>',
formation:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
sprout:'<path d="M12 21v-9m0 5C6 17 3 13 3 8c5 0 9 3 9 9Zm0-5c0-5 4-9 9-9 0 6-3 10-9 10"/>',
hint:'<path d="M8 14c-4-5-.7-10.5 4-10.5s8 5.5 4 10.5l-2 2.5h-4zM10 20h4"/>',
heroes:'<path d="M4 8h16l-4-2-2-4H9L7 6zM8 9c0 7 8 7 8 0M3 20v-2c3-5 6-4 9-1 3-3 6-4 9 1v2z"/>',
fusion:'<path d="m4 4 3 1 12 13-2 2L5 7zM20 4l-3 1-5 6m-3 3-4 4 2 2 4-5M3 18l4 4m10 0 4-4"/><path d="m12 3 .5 1.5L14 5l-1.5.5L12 7l-.5-1.5L10 5l1.5-.5z"/>',
farm:'<path d="M3 16c4-3 13-3 18 0M3 19c5-3 13-3 18 0M12 14V9c0-3 3-6 7-6 0 4-2 7-7 7m0 2C7 12 5 9 5 6c5 .4 7 3 7 6Z"/>',
store:'<path d="M3 5h18v15H3zM3 12h18M12 5v15M6 8h3m6 0h3M6 15h3m6 0h3M2 3h20"/>',
brew:'<path d="M6 11c-2 3-2 6 2 8h8c4-2 4-5 2-8zM4 12H2l2 4m15-4h3l-2 4M5 21h14M8 9h8m-6-1V6h4v2m-5-4 1-2m4 2 1-2"/>',
research:'<path d="M3 5c4-.8 7 .3 9 2 3-2 5-2.8 9-2v14c-4-.5-7 .3-9 2-3-2-6-2.5-9-2zM12 7v14m-6-12 3 1m6 0 3-1m-12 4 3 1m6 0 3-1"/>',
market:'<path d="M3 8 5 3h14l2 5M3 8v2c1 2 3 2 4.5 0 1.5 2 3 2 4.5 0 1.5 2 3 2 4.5 0 1.5 2 3.5 2 4.5 0V8zM5 12v8h14v-8m-11 8v-5h5v5M2 21h20"/>',
auto:'<path d="M3 12a9 9 0 0 1 15-6l2 2m0-5v5h-5M21 12a9 9 0 0 1-15 6l-2-2m0 5v-5h5"/><path d="m10 9 5 3-5 3z"/>',
shelf:'<path d="M3 21h18M4 3h3v18H4zm4 2h3v16H8zm4.5 1.2 2.8-.8 4 14.6-2.8.8z"/>',scroll:'<path d="M7 3h11a2 2 0 0 1 2 2v2h-4M7 3a2 2 0 0 0-2 2v12H3v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7M7 3a2 2 0 0 1 2 2v12m0 4a2 2 0 0 0 2-2v-2H5m6-9h4m-4 4h4"/>',brush:'<path d="M20 3 9.5 13.5M8 14c-2 0-3.5 1.5-3.5 3.5 0 1.5-1 2.5-2 3 4 1 8-.5 8-4 0-1.5-1-2.5-2.5-2.5zM13 10l1 1"/>',flag:'<path d="M5 21V3m0 1h11l-2.5 4L16 12H5"/><path d="M10 17l4 4m0-4-4 4"/>',close:'<path d="m6 6 12 12m0-12L6 18"/>',relics:'<path d="m12 2 8 8-8 12-8-12zM4 10h16m-8-8-3 8 3 12 3-12z"/>',codex:'<path d="M5 3h14v18H5zM8 3v18m3-13h5m-5 4h5"/>',speaker:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>'
};
function icon(name){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[name]||'')+'</svg>'}
function paintIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);el.removeAttribute('data-icon')})}
