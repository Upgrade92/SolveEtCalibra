import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 1000
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Guide,DejaVu Sans,25,&H00FFFFFF,&H00FFFFFF,&H00312111,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
const num = (n) => String(n).padStart(2, '0')
function time(seconds) {
  const ticks = Math.round(seconds * 100)
  return (
    '0:' +
    num(Math.floor(ticks / 6000)) +
    ':' +
    num(Math.floor(ticks / 100) % 60) +
    '.' +
    num(ticks % 100)
  )
}

// libass renders the guide in its own 100 px band and animates the pointer
// between measured control positions. The app itself stays unmodified.
function overlay(film, targets) {
  let output = header
  function event(start, end, style, content) {
    output +=
      [
        'Dialogue: 0',
        time(start),
        time(end),
        'Guide',
        '',
        0,
        0,
        0,
        '',
        '{' + style + '}' + content,
      ].join(',') + '\n'
  }
  const pos = (x, y) => '\\pos(' + x + ',' + y + ')'
  const mint = '\\1c&HCEE96D&'
  const rect = (w, h) => 'm 0 0 l ' + w + ' 0 ' + w + ' ' + h + ' 0 ' + h + ' 0 0'
  event(0, film.duration, '\\move(-1280,96,0,96)\\p1' + mint, rect(1280, 4))
  event(0, film.duration, pos(126, 19) + '\\p1\\1c&H715441&', rect(2, 56))
  event(
    0,
    film.duration,
    pos(26, 16) + '\\fs16\\b1\\fsp2' + mint,
    film.english ? 'STEP' : 'SCHRITT',
  )
  event(
    0,
    film.duration,
    pos(1250, 15) + '\\an9\\fs19\\b1' + mint,
    'SolveEtCalibra   /   ' + film.id,
  )

  let prevX = 620,
    prevY = 480
  for (const [i, target] of targets.entries()) {
    const { x, y, box, start, end, change, click } = target
    const { label, instruction } = film.chapters[i]
    event(start, end, pos(24, 40) + '\\fs25\\b1', num(i + 1) + ' / ' + num(targets.length))
    event(start, end, pos(154, 10) + '\\fs29\\b1', label)
    event(start, end, pos(154, 49) + '\\fs24\\1c&HF5E8DB&', instruction)
    const bottom = y + 100
    const stop = click ? change : end - 0.18
    event(
      start + 0.6,
      stop,
      pos(Math.round(box.x) - 4, Math.round(box.y) + 96) +
        '\\fad(150,90)\\p1\\1a&HFF&\\3c&H0083FF&\\bord3',
      rect(Math.round(box.width) + 8, Math.round(box.height) + 8),
    )
    if (click) {
      event(
        change - 0.38,
        change + 0.32,
        pos(x, bottom) +
          '\\an5\\p1\\1a&HEB&\\3c&H0083FF&\\bord4\\fad(100,300)\\t(\\fscx240\\fscy240)',
        'm 12 0 b 19 0 24 5 24 12 24 19 19 24 12 24 5 24 0 19 0 12 0 5 5 0 12 0',
      )
    }
    const pointer = 'm 0 0 l 2 28 9 21 15 34 21 31 15 18 26 18 0 0'
    const edge = '\\p1\\bord2\\3c&H352110&'
    // Three linear sections give the pointer a gentle acceleration and stop.
    const keys = [
      [0, 0],
      [0.2, 0.12],
      [0.7, 0.88],
      [0.9, 1],
    ]
    const xy = (factor) => [
      Math.round(prevX + (x - prevX) * factor),
      Math.round(prevY + (bottom - prevY) * factor),
    ]
    for (let k = 1; k < keys.length; k++) {
      const [from, a] = keys[k - 1],
        [to, b] = keys[k]
      event(
        start + from,
        start + to,
        '\\move(' + [...xy(a), ...xy(b)].join(',') + ')' + edge,
        pointer,
      )
    }
    // Fade after the click so the result underneath remains readable.
    event(
      start + 0.9,
      click ? change + 0.35 : start + 1.35,
      pos(x, bottom) + edge + '\\fad(0,350)',
      pointer,
    )
    prevX = x
    prevY = bottom
  }
  return output
}

export async function render(dir, film, { frames, targets }) {
  assert(
    film.english
      ? film.duration >= 90 && film.duration <= 150
      : film.duration >= 45 && film.duration <= 60,
  )
  const list = frames.map(
    ({ name, time }, i) =>
      'file ' + name + '\nduration ' + ((frames[i + 1]?.time ?? film.duration) - time).toFixed(2),
  )
  // concat needs one more timestamp for the duration of the final image.
  list.push('file ' + frames.at(-1).name)
  await writeFile(join(dir, 'frames.txt'), list.join('\n') + '\n')
  await writeFile(join(dir, 'guide.ass'), overlay(film, targets))
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'concat',
      '-i',
      'frames.txt',
      '-t',
      String(film.duration),
      '-vf',
      'fps=20,pad=1280:1000:0:100:color=0x10243b,ass=guide.ass,format=yuv420p',
      '-an',
      '-c:v',
      'libvpx-vp9',
      '-crf',
      film.english ? '28' : '26',
      '-b:v',
      '0',
      '-deadline',
      'realtime',
      '-cpu-used',
      '6',
      '-row-mt',
      '1',
      '-threads',
      '4',
      '-g',
      film.english ? '200' : '80',
      ...(film.english ? ['-force_key_frames', film.chapters.map((c) => c.start).join(',')] : []),
      film.file,
    ],
    { cwd: dir, stdio: 'inherit' },
  )
  const result = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-of',
        'json',
        '-show_entries',
        'format=duration,size:stream=codec_name,width,height',
        film.file,
      ],
      { cwd: dir, encoding: 'utf8' },
    ),
  )
  assert.deepEqual(result.streams, [{ codec_name: 'vp9', width: 1280, height: 1000 }])
  assert(Math.abs(Number(result.format.duration) - film.duration) < 0.1)
  console.log(film.file, film.duration + ' s', result.format.size + ' bytes')
}
