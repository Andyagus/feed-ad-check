document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  const text = document.querySelector('textarea').value.trim();
  const urls = [];
  for (const word of text.split(/\s+/)) {
    const link = word.replace(/^[<(]+|[.,;!)>]+$/g, '');
    if (/^https?:\/\//i.test(link)) urls.push(link);
    else if (/^(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?$/i.test(link)) urls.push('https://' + link);
  }
  const result = FeedAdCheck.assess(text, urls);
  const title = document.createElement('h2');
  title.textContent = result.title;
  document.querySelector('#result').replaceChildren(title, FeedAdCheck.details(result));
});
