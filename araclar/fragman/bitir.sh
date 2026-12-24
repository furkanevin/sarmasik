#!/bin/sh
# Görüntü ile sesi birleştirir: output/Sarmasik-Fragman.mp4 (1080p) ve paylaşmalık 720p.
cd "$(dirname "$0")/../.."; G=tmp/fragman/goruntu.mp4; S=tmp/fragman/ses.wav
M="-metadata title=Sarmaşık -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -af volume=-1.8dB -c:a aac -b:a 320k -shortest"
ffmpeg -y -loglevel error -i $G -i $S -map 0:v -map 1:a -c:v h264_nvenc -preset p6 -tune hq -rc vbr -cq 21 -b:v 0 -maxrate 34M -bufsize 60M -bf 3 -spatial-aq 1 -pix_fmt yuv420p $M output/Sarmasik-Fragman.mp4 &
ffmpeg -y -loglevel error -i $G -i $S -map 0:v -map 1:a -vf scale=1280:720:flags=lanczos -c:v h264_nvenc -preset p6 -tune hq -rc vbr -b:v 4600k -maxrate 9M -bufsize 14M -bf 3 -spatial-aq 1 -pix_fmt yuv420p $M output/Sarmasik-Fragman-720p.mp4 &
wait; ls -la output/Sarmasik-Fragman*
