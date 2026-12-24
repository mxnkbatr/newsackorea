# Newsac Korea (newsackorea.com)

Солонгос хэлтэй мэдээний сайт. newsac.mn-ээс тусдаа: өөрийн код, өөрийн мэдээллийн сан, өөрийн админтай.

## Энэ компьютер дээр үзэх

    npm install
    npm run sample   # зохиомол жишээ мэдээ (.data хавтсанд)
    npm run dev      # http://localhost:5290, админ: /admin

Мэдээллийн сан холбоогүй үед бүх зүйл зөвхөн `.data` хавтсанд хадгалагдана, админ нэвтрэлт асуухгүй.
Энэ горим Vercel дээр хэзээ ч ажиллахгүй.

## Нийтэд гаргах

1. **Supabase**: newsackorea-д зориулж ШИНЭ төсөл үүсгэнэ (newsac.mn-ийнхийг биш). SQL Editor дээр `supabase/schema.sql`-ийг нэг удаа ажиллуулна.
2. Authentication → Sign In / Providers дээр "Allow new users to sign up"-г унтраана. Authentication → Users дээр өөрийн бүртгэлийг үүсгэнэ.
3. SQL Editor дээр өөрийгөө эзэн болгоно (и-мэйлээ солиод):

       insert into public.staff (user_id, name, role)
       select id, 'Нэр', 'owner' from auth.users where email = 'you@example.com';

   Редактор нэмэхдээ мөн адил, `'owner'`-ийн оронд `'editor'`. Редактор бичиж нийтэлнэ, зөвхөн эзэн устгана.
4. **Vercel**: энэ төслийг шинэ project болгож оруулаад `.env.example` доторх хоёр утгыг Environment Variables-д нэмнэ. Дараа нь newsackorea.com домэйнийг тухайн project-д холбоно.

## Ангилал солих

`src/lib/config.ts`. Нэрийг (`label`) чөлөөтэй солино, `slug`-ийг бүү соль: хуучин мэдээ түүгээр холбогдсон.

## Автомат постер

Мэдээтэй хамт `posts` хүснэгтэд hook үгс орвол сайт өөрөө Wikimedia Commons-оос эрхтэй зураг олж, 1080×1080 слайд зурж, Instagram-д гаргана. Админ → **Постер** дээр бүгд харагдана, тэндээс асааж зогсооно (анхнаасаа унтраалттай).

1. Supabase SQL Editor дээр `supabase/posts.sql`-ийг нэг удаа ажиллуулна.
2. Vercel → Environment Variables (Production, Sensitive):
   - `SUPABASE_SECRET_KEY`: Supabase → Project Settings → API Keys → secret key
   - `CRON_SECRET`: өөрөө зохиосон 32+ тэмдэгт
   - `INSTAGRAM_TOKEN`: Meta for Developers дээрх апп-аас авсан @newsackorea-ийн урт хугацааны түлхүүр. Эрх: `instagram_business_basic`, `instagram_business_content_publish`. Систем өөрөө 7 хоног тутам сунгана. Өөр аккаунтын түлхүүрээр хэзээ ч постлохгүй.
3. Цаг: Supabase → Integrations дээр Cron, pg_net-ийг асаана. Vault дээр `cron_secret` нэртэй нууц үүсгэж CRON_SECRET-ийн утгыг хийнэ. Дараа нь:

       select cron.schedule('robot', '*/15 * * * *', $$
         select net.http_post(
           url := 'https://www.newsackorea.com/api/robot',
           headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
           timeout_milliseconds := 300000)
       $$);

"Илгээж байна" төлөвт гацсан пост бол Instagram хариу өгөөгүй гэсэн үг: Instagram дээр гарсан эсэхийг хүн шалгана. Давхар гарахаас сэргийлж систем өөрөө дахин илгээдэггүй.
