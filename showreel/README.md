# Showreel 2026

The current showreel is `output/igor-szuniewicz-showreel-2026-collage.mp4`: 2:10,
1920 × 1080, 60 fps, H.264, 78 MB. It opens with a paper montage to Igor's own
music for Ray, then goes through the projects. `output/collage-poster.webp` is its
still picture. The scripts are in `editions/collage/`.

`body.py` holds the chapters, their words and times, `film.py` the opening and the
ending, `sound.py` the sound. `render.sh` makes the whole film on a Mac in an empty
work folder. It reads the two films before it, `paper` and `editorial-v3`, so keep
both. The photos and game clips it cuts from stay with Igor in `assets/source/`
(`collage/`, `omw-*.mp4`, `tailwater-walk.mp4`), because the repository is public.
The script does not replace the film in `output/`: watch the new one, then copy it.

## The paper edition

`output/igor-szuniewicz-showreel-2026-paper.mp4` was on the site until
1 January 2027: 2:29, 57 MB. The rest of this section is about that one.

The first frame already shows the name, because players use it as the thumbnail.
Each clip then gets a panel in its project's colour that says in one sentence
what Igor did. After about five seconds the panel leaves and a small tab with the
name stays until the clip ends, with the credit for other people's music or
sound. The reel ends with his address.

### Change something

Words, times and positions are in `paper.json`. Then run:

```sh
node showreel/render-paper.cjs
```

Cut-outs, letters and colours are read from `src/` every time, so run the same
command after one of them changes. `--stills` only makes pictures of the paper
pieces. `--only=ray,audioq` renders only those clips. The others are copied from
the present film without encoding them again, so their pictures stay exactly the
same and their clean clips are not needed. It stops if FFmpeg's x264 writes other
headers than the present film has, because both kinds do not fit in one file.

It needs FFmpeg and Playwright. The first run also needs Python with `numpy` and
`opencv-contrib-python-headless` (`PYTHON=/path/to/python`), about an hour and
5 GB of memory, because it has to take the old captions out of five clips. The
clean clips stay in `showreel/build/paper/`, and later runs take about ten
minutes. `REEL_WORK` names another folder and `REEL_THREADS` the number of
threads.

The script stops with an error if the length or the sound differs from the
previous edition, if the file is over 80 MB, or if a wrong picture flashes up for
a frame or two. The present film is replaced only when all of that is in order.

## Words

- Follow `HUMANIZE-GUIDE.md`: one plain sentence, no tool names.
- Say whose music, sound or voices they are when they are not Igor's.
- Sentences are 56 px and credits 44 px, so that they can be read on a phone.
- Keep the panels left of the thing to look at in the film.

### Where it comes from

The edit and the sound are those of the previous edition,
`output/igor-szuniewicz-showreel-2026-editorial-v3.mp4`. The sound is copied, not
encoded again. Keep that file and the `editorial-v2` one: the new edition is
built from them. `timeline.json` in `editions/editorial-v3/` lists every cut, and
`SOURCE-FILMS.md` says where the clips were taken from.

One Means Wait was called Tailwater until 25 December 2026. The older editions,
their notes and the names of their source files keep that name.

The older editions were made by `render.cjs`, `editorial-captions.cjs`,
`render-web.cjs`, `render-hero.cjs` and `render-preview.cjs`, with the
`showreel:*` commands in `package.json`. They need the original recordings in
`assets/source/`, which are not in Git. `npm run showreel:sources` downloads six
of them. Two are Igor's own recordings and have to come from him:

- `not-today-gameplay-round2.mp4` is 2:43–3:45 of his own recording from
  2 April 2026.
- `tailwater-walk.mp4` joins `partial.mp4` and `walk.wav` from
  `Hands/unreal/recording`. The picture and the sound ran at different speeds:

```sh
ffmpeg -i partial.mp4 -i walk.wav -map 0:v -map 1:a -c:v copy -af "asetrate=45000,aresample=48000" -t 35.6 -c:a flac -strict -2 showreel/assets/source/tailwater-walk.mp4
```

With all the originals back, the clips could be cut again without old captions
and `clean-captions.py` would no longer be needed.
