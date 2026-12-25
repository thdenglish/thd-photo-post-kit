# THD Photo Post Kit

**You did the job and took the photos. Your AI agent makes the post.**

[Русский](README.ru.md)

![Sample slides](examples/preview.jpg)

For people who work with their hands: nails, hair, cakes, air conditioning, repairs, painting, hauling, cleaning. Give your agent the photos and one sentence about the job, in any language. You get a picture, a carousel or a short video, plus a caption. The post can be in English, Spanish, Russian and many other languages.

**Your real photos, not generated ones.** Nothing is drawn by AI. Your agent reads the instructions, looks at your photos and writes the words; ordinary code puts the slides together. So there is no paying for image generation, and the colors and fonts are the same every time.

## With an AI agent

You need an agent that can run commands, such as Muse, Dot, Claude Code or Codex. A phone is enough if your agent works there: the first real post was made with Muse, from a phone. Send it this:

> Open https://github.com/thdenglish/thd-photo-post-kit, read AGENTS.md and set it up. Then make a post from my photos. What I did: …

No forms to fill in: you get a finished post first. Then add your company name and phone, change the color, or ask for a video with music.

**Colors:** navy, black, green, burgundy, graphite, beige, or the ones on your truck and business card. Just tell the agent.

![Six color sets](examples/colors.jpg)

**Next time you don't need the link.** Send the photos to the same agent and say what you did: "Hauled paper rolls, delivered. Make a post like last time." If the agent has forgotten, send the link again.

## Without an agent

Download [before-after.html](before-after.html) and open it in a browser. Pick two photos, choose the job, save the picture. Your photos stay on your device. This page writes in English only.

## By hand

```
npm ci --omit=dev
npm run post -- hvac --video
```

The result is in `out/hvac`. The file format is in [AGENTS.md](AGENTS.md).

## What's inside

- Nine kinds of slides, for a post and for a vertical video.
- Two background photos and two sounds, free to use: [CREDITS.md](CREDITS.md).
- Links to free music and stock photos.

## Good to know

- The kit itself sends your photos nowhere. If you use an AI agent, the agent's own service sees what you give it.
- The kit itself doesn't post anything. Check every picture, then share it, or tell your agent to post it if it has access to your account.
- The video has no music unless you want it. Ask your agent: it can offer free tracks from Mixkit. Check the license: you are the one who publishes.
- The photos in the samples are drawings.

## License

The code is [MIT](LICENSE). The Inter font is under the [SIL Open Font License](src/fonts/OFL.txt). The kit uses [Remotion](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md), which has its own license: free for individuals and small companies, up to three people; larger companies need a paid one.

## Who made this

**THD** stands for *To Have Done*. We build things that help people get one thing done today. This kit started as the tool we use for our own posts.

[THD Today](https://thdtoday.com): work, education, and starting a business in the U.S. (mostly in Russian). [THD English](https://thdenglish.com): practical English for life and work in the U.S.
