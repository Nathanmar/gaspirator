"""Send requests at the same time, to check the locks that keep them from racing."""

import threading
from concurrent.futures import ThreadPoolExecutor

import httpx2


def send_together(base_url: str, requests: list[tuple[str, str, dict]]) -> list[httpx2.Response]:
    """Send every (method, path, httpx keyword arguments) at once, each on its own
    connection; return the responses in the same order."""
    barrier = threading.Barrier(len(requests))

    def send(request: tuple[str, str, dict]) -> httpx2.Response:
        method, path, kwargs = request
        with httpx2.Client(base_url=base_url, timeout=30) as client:
            barrier.wait()
            return client.request(method, path, **kwargs)

    with ThreadPoolExecutor(max_workers=len(requests)) as pool:
        return list(pool.map(send, requests))
