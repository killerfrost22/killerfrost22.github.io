// Preserve room and Open-Mic invites, including older #join links.
location.replace(document.querySelector('link[rel="canonical"]').href + location.search + location.hash);
