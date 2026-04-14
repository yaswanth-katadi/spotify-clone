const toggleTheme = () => {
    let currentTheme = localStorage.getItem("theme") === "light" ? "dark" : "light";
    localStorage.setItem("theme", currentTheme);
    applyTheme();
};

const applyTheme = () => {
    let theme = localStorage.getItem("theme") || "dark";
    document.getElementById("theme").href = `${theme}.css`;
    document.getElementById("togglebtn").innerText = `${theme}_mode`;
};
applyTheme();

const login = () => {
    let username = document.getElementById("usernameInput").value;
    let email = document.getElementById("emailInput").value;
    let errorDiv = document.getElementById("loginErrorMessage");

    if (username === "" || email === "") {
        errorDiv.innerText = "Please enter both username and email!";
        errorDiv.style.display = "block";
    } else if (!email.endsWith("@gmail.com")) {
        errorDiv.innerText = "Email must end with @gmail.com!";
        errorDiv.style.display = "block";
    } else {
        localStorage.setItem("user", username);
        window.location.href = "spotify.html";
    }
};

const logout = () => {
    localStorage.removeItem("user");
    window.location.href = "index.html";
};

const showPremiumModal = () => document.getElementById("overlay").style.display = "flex";
const hidePremiumModal = () => document.getElementById("overlay").style.display = "none";

let songs = [];
let currentSongIndex = 0;
let playing = false;
let searchTimer = null;

window.onload = () => {
    let username = localStorage.getItem("user");
    if (username && document.getElementById("greetingMessage")) {
        document.getElementById("displayedUsername").innerText = username;
        let hour = new Date().getHours();
        document.getElementById("greetingMessage").innerText = 
            hour < 12 ? `Good Morning, ${username}!` : hour < 17 ? `Good Afternoon, ${username}!` : `Good Evening, ${username}!`;
    }

    let audio = document.getElementById("audio");
    if (audio) {
        audio.onended = () => changeSong(1);
        audio.ontimeupdate = () => {
            if (audio.duration) {
                document.getElementById("progressSeekbar").value = (audio.currentTime / audio.duration) * 100;
                document.getElementById("currentTimeDisplay").innerText = formatTime(audio.currentTime);
                document.getElementById("totalDurationDisplay").innerText = formatTime(audio.duration);
            }
        };
    }
    migratePlaylists();
    renderSidebarPlaylists();
    fetchSongs("english pop hits", 50);
};

const formatTime = seconds => `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;

const seekSong = () => {
    let audio = document.getElementById("audio");
    audio.currentTime = audio.duration * (document.getElementById("progressSeekbar").value / 100);
};

const changeVolume = () => document.getElementById("audio").volume = document.getElementById("volumeSlider").value;

const loadSong = (index) => {
    if (index < 0 || index >= songs.length) return;
    currentSongIndex = index;
    document.getElementById("playerSongTitle").innerText = songs[index].title;
    document.getElementById("playerArtistName").innerText = songs[index].artist;
    document.getElementById("playerCoverImage").src = songs[index].cover;
    document.getElementById("audio").src = songs[index].preview;
};

const playSelectedSong = (index) => {
    loadSong(index);
    if (!playing) togglePlay();
    else document.getElementById("audio").play();
};

const togglePlay = () => {
    let audio = document.getElementById("audio");
    if (!audio.src) return;
    playing ? audio.pause() : audio.play();
    playing = !playing;
    document.getElementById("play").innerHTML = playing ? "pause" : "play_arrow";
};

const changeSong = (step) => {
    currentSongIndex = (currentSongIndex + step + songs.length) % songs.length;
    loadSong(currentSongIndex);
    if (playing) document.getElementById("audio").play();
};
const nextSong = () => changeSong(1);
const prevSong = () => changeSong(-1);

const fetchSongs = (query, limit = 30) => {
    let albumsDiv = document.getElementById("albums");
    if (!albumsDiv) return;
    albumsDiv.innerHTML = "";

    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=${limit}`)
        .then(res => res.json())
        .then(data => {
            if (!data.results.length) {
                albumsDiv.innerHTML = "<p class='apierror'>No songs found. Try a different search!</p>";
                return;
            }
            songs = data.results.filter(t => t.previewUrl).map(t => ({
                title: t.trackName, artist: t.artistName,
                cover: t.artworkUrl100.replace("100x100", "400x400").replace("http://", "https://"),
                originalCover: t.artworkUrl100.replace("http://", "https://"),
                preview: t.previewUrl.replace("http://", "https://")
            }));
            renderSongs();
        })
        .catch(() => albumsDiv.innerHTML = "<p class='apierror'>Could not load songs. Check your connection.</p>");
};

const renderSongs = () => {
    document.getElementById("albums").innerHTML = songs.map((song, i) => `
        <div class='song'>
            <div class='coverbox' onclick='playSelectedSong(${i})'>
                <img src='${song.cover}' class='cover' alt='${song.title}' onerror="this.src='${song.originalCover}'; this.onerror=null;">
                <div class='playoverlay playoverlay-lg material-symbols-outlined'>play_arrow</div>
            </div>
            <h3 class='card-song-title'>${song.title}</h3>
            <p class='card-artist-name'>${song.artist}</p>
            <button class='add-to-playlist-button add-btn-icon material-symbols-outlined' onclick='showPlaylistMenu(${i})' title='Add to playlist'>add</button>
        </div>`).join("");
};

const searchSongs = () => {
    clearTimeout(searchTimer);
    let input = document.getElementById("search").value.trim();
    if (input.length === 0) return goHome();
    if (input.length < 2) return;
    
    document.getElementById("sectiontitle").innerText = `Results for "${input}"`;
    searchTimer = setTimeout(() => {
        closePlaylistView();
        fetchSongs(input);
    }, 400);
};

const goHome = () => {
    document.getElementById("search").value = "";
    document.getElementById("sectiontitle").innerText = "Trending Now 🔥";
    closePlaylistView();
    fetchSongs("english pop hits", 50);
};

const getPlaylists = () => JSON.parse(localStorage.getItem("playlists") || "[]");
const savePlaylists = list => localStorage.setItem("playlists", JSON.stringify(list));

const migratePlaylists = () => {
    let parsed = getPlaylists();
    if (parsed.length > 0 && typeof parsed[0] === "string") {
        savePlaylists(parsed.map(name => ({ name, songs: [] })));
    }
};

const createPlaylist = (inputId) => {
    let input = document.getElementById(inputId);
    let name = input?.value.trim();
    if (!name) return;
    
    let playlists = getPlaylists();
    playlists.push({ name, songs: [] });
    savePlaylists(playlists);
    input.value = "";
    
    renderPlaylists();
    renderSidebarPlaylists();
};

const deletePlaylist = (index) => {
    let playlists = getPlaylists();
    let name = playlists[index].name;
    playlists.splice(index, 1);
    savePlaylists(playlists);
    renderPlaylists();
    renderSidebarPlaylists();
};

const openLibrary = () => {
    document.getElementById("librarypanel").classList.add("open");
    document.getElementById("liboverlay").classList.add("open");
    renderPlaylists();
};

const closeLibrary = () => {
    document.getElementById("librarypanel").classList.remove("open");
    document.getElementById("liboverlay").classList.remove("open");
};

const renderPlaylists = () => {
    let libContainer = document.getElementById("liblist");
    if (!libContainer) return;
    
    let playlists = getPlaylists();
    libContainer.innerHTML = playlists.length === 0 
        ? "<p class='libempty'>No playlists yet.<br>Create one below!</p>" 
        : playlists.map((p, i) => `
            <div class='libitem'>
                <span class='libitemname' onclick='closeLibrary(); openPlaylistView(${i})'>
                    <span class='material-symbols-outlined lib-icon-sm'>library_music</span> ${p.name} (${p.songs.length})
                </span>
                <button class='libdelete material-symbols-outlined' onclick='deletePlaylist(${i})'>delete</button>
            </div>`).join("");
};

const renderSidebarPlaylists = () => {
    let container = document.getElementById("sidebarplaylists");
    if (!container) return;
    
    let playlists = getPlaylists();
    container.innerHTML = playlists.length === 0 
        ? "<p class='libempty libempty-mt'>No playlists yet.</p>"
        : playlists.map((p, i) => `
            <div class='entry' onclick='openPlaylistView(${i})'>
                <span class='material-symbols-outlined entry-icon'>library_music</span>
                <span class='txt'>${p.name} (${p.songs.length})</span>
            </div>`).join("");
};

const showPlaylistMenu = (songIndex) => {
    let playlists = getPlaylists();
    let menu = document.getElementById("playlistmenu");
    
    menu.innerHTML = playlists.length === 0 
        ? `<p class='menutitle'>No Playlists</p><p class='menumsg'>Create a playlist first from the sidebar!</p><button class='menuclose' onclick='hidePlaylistMenu()'>OK</button>`
        : `<p class='menutitle'>Add to Playlist</p>
           ${playlists.map((p, i) => `<button class='menuitem' onclick='addSongToPlaylist(${songIndex}, ${i})'><span class='material-symbols-outlined menu-icon-sm'>library_music</span> ${p.name}</button>`).join("")}
           <button class='menuclose' onclick='hidePlaylistMenu()'>Cancel</button>`;
           
    menu.style.display = "flex";
    document.getElementById("menuoverlay").style.display = "block";
};

const hidePlaylistMenu = () => {
    document.getElementById("playlistmenu").style.display = "none";
    document.getElementById("menuoverlay").style.display = "none";
};

const addSongToPlaylist = (songIndex, playlistIndex) => {
    let playlists = getPlaylists();
    let song = songs[songIndex];
    
    if (!playlists[playlistIndex].songs.some(s => s.title === song.title && s.artist === song.artist)) {
        playlists[playlistIndex].songs.push({ 
            title: song.title, artist: song.artist, 
            cover: song.cover, originalCover: song.originalCover, 
            preview: song.preview 
        });
        savePlaylists(playlists);
        syncPlaylists();
    }
    hidePlaylistMenu();
};

const openPlaylistView = (index) => {
    let playlists = getPlaylists();
    if (index < 0 || index >= playlists.length) return;
    let playlist = playlists[index];

    document.getElementById("maincontent").style.display = "none";
    let view = document.getElementById("playlistview");
    view.style.display = "block";

    let headerHtml = `
        <div class='playlist-header-container'>
            <button class='back-to-home-button' onclick='closePlaylistView()'>← Back</button>
            <div>
                <h2 class='playlist-title'>${playlist.name}</h2>
                <p class='playlist-song-count'>${playlist.songs.length} song${playlist.songs.length !== 1 ? "s" : ""}</p>
            </div>
        </div>`;

    let contentHtml = playlist.songs.length === 0 
        ? "<p class='playlist-empty-message'>No songs yet.<br>Search for songs and tap + to add them!</p>"
        : "<div class='playlist-songs-list'>" + playlist.songs.map((s, i) => `
            <div class='playlist-song-row' onclick='playPlaylistSong(${index}, ${i})'>
                <span class='playlist-song-number'>${i + 1}</span>
                <img src='${s.cover}' class='playlist-song-image' onerror="this.src='${s.originalCover}'; this.onerror=null;">
                <div class='playlist-song-details'>
                    <h4 class='playlist-song-title'>${s.title}</h4>
                    <p class='playlist-artist-name'>${s.artist}</p>
                </div>
                <button class='remove-song-button material-symbols-outlined' onclick='event.stopPropagation(); removeFromPlaylist(${index}, ${i})'>delete</button>
            </div>`).join("") + "</div>";

    view.innerHTML = headerHtml + contentHtml;
};

const closePlaylistView = () => {
    document.getElementById("maincontent").style.display = "block";
    document.getElementById("playlistview").style.display = "none";
};

const playPlaylistSong = (playlistIndex, songIndex) => {
    songs = getPlaylists()[playlistIndex].songs.slice();
    loadSong(songIndex);
    playing ? document.getElementById("audio").play() : togglePlay();
};

const removeFromPlaylist = (playlistIndex, songIndex) => {
    let playlists = getPlaylists();
    playlists[playlistIndex].songs.splice(songIndex, 1);
    savePlaylists(playlists);
    openPlaylistView(playlistIndex);
    renderSidebarPlaylists();
};

