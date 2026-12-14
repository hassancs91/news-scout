# The two prompts

Paste the first one into Claude Code in an empty folder that holds only your `.env` file. In the video it took 11 minutes. Your result will not be the same as mine, and that is normal.

The mascot lines were changed, to describe the one in this repo.

## 1. Build the agent

> Build me an AI agent called News Scout. When I type /scout, it reads the latest AI news and gives me a short list of what is worth my time.
>
> Brain: you, Claude Code. You run the steps and make the final choice. Open each pick and read it before you say why it matters.
>
> Tool: a small script that gets the posts of the last 2 days from Hacker News (its free API) and three RSS feeds: Simon Willison, Hugging Face and Google AI. No login, no API key, and it only reads.
>
> Context: three MD files that I can edit: who I am, what I am building, and what I don't care about. Fill them with an example for now.
>
> Decision model: Jev, from TypeSafe (docs: https://docs.typesafe.ai). It reads my context and answers "worth it for me?" for every post with yes or no. When it is less than 70% sure, count it as not sure, and you decide that one. My key is in the .env file.
>
> Give me 5 picks at most, each with its link and one line on why it matters to me.
>
> Show the result on an impressive animated web page, and open it in my browser. The page replays the run with the real data: the posts fly in, Jev stamps each one yes, no or not sure with its percentage, a little mascot works at a desk and decides the not sure ones, then my picks land as big cards. Style: paper stickers on a near-white background, thick black outlines, one yellow accent. Smooth motion, and a replay button. Make it one fixed template that the agent fills, so it looks the same on every run.
>
> Test it on real posts, and look at the page yourself, before you tell me it's done.

## 2. Make the page a show (optional)

> The page works, now make it a show. I will film it full screen at 1920x1080, so everything must be big and readable on a phone.
>
> 1. One full-screen stage, no scrolling, no empty areas. The wall of posts fills its space.
> 2. The mascot is the star: at least three times bigger, and he is a little scout: a round yellow body, a big hat, two large round eyes, two short arms and legs. He has a life: he blinks, types, looks at the posts when they land.
> 3. A not sure post really flies from the wall to his desk and grows so I can read it. He reads it, thinks, then stamps it YES or NO with a real hit, and it flies back to the wall, or into the bin.
> 4. The ending is the best moment: the rejected posts fall off the page like paper, the picks fly from their place on the wall to the middle and become big cards that fill the screen, one after the other, each landing with a hit. The mascot stands next to them and celebrates. Each card shows its number, title, why it matters to me, and a badge: "Jev was sure" with the percentage, or "Claude decided".
> 5. The whole replay takes about 20 seconds. The numbers count up as it runs. Add ?speed=2 to the address to play it faster.
>
> Keep the paper sticker style and the real data. It must also look right with 1 pick and with 5 picks. Look at the moving page yourself at 1920x1080, several frames for each part, and fix what looks wrong before you tell me it's done.

## One rule I added after testing

If you can't open the page of a post, drop the post. Never explain a post from its title or its comments.
