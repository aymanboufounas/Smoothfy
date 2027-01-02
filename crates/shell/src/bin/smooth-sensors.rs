//! Smooth AI, 2027-01-01. Private stdio between the island and Smooth's platform code.
//! No listener, filesystem commands, telemetry files, or shell expansion.
use serde_json::{json, Value};
use smooth_platform::{image, media, power, stats};
use std::io::{self, BufRead, Write};
use std::sync::Arc;

fn send(value: Value) {
    let mut out = io::stdout().lock();
    let _ = writeln!(out, "{value}");
    let _ = out.flush();
}

fn command(v: &Value) -> Option<media::Cmd> {
    use media::Cmd::*;
    match v["op"].as_str()? {
        "toggle" => Some(Toggle),
        "previous" => Some(Prev),
        "next" => Some(Next),
        "seek" => Some(Seek(v["at"].as_f64()?.clamp(0.0, 604800.0))),
        "source" => Some(Source(v["index"].as_u64()?.min(1024) as usize)),
        _ => None,
    }
}

fn main() {
    let media = media::start(
        Arc::new(|track| {
            let item = track.map(|t| {
                let art = t.cover.as_ref().and_then(|p| image::png(&p.shrink(144, 144)).ok());
                let at = t.now();
                json!({"title":t.title, "artist":t.artist, "playing":t.playing, "at":at,
                       "duration":t.duration, "seek":t.can_seek, "next":t.can_next, "prev":t.can_prev,
                       "index":t.source, "sources":t.sources, "art":art})
            });
            send(json!({"track":item}));
        }),
        Arc::new(|_| {}),
    );
    let mut sampler = stats::Sampler::default();
    let ask = stats::Ask { gpu: true, celsius: true, ..Default::default() };
    send(json!({"ready":true}));
    for line in io::stdin().lock().lines().map_while(Result::ok) {
        let Ok(msg) = serde_json::from_str::<Value>(&line) else { continue };
        if msg["op"] == "gpu" {
            let status = sampler.sample(&ask);
            let battery = power::battery().map(|b| json!({
                "percent": b.percent, "plugged": b.plugged, "charging": b.charging, "minutes": b.minutes
            }));
            let rows = status.gpus.into_iter().map(|g| {
                json!({"id":g.id.to_string(), "name":g.name, "load":g.load*100.0, "temp":g.celsius,
                       "used":g.used / 1048576, "total":g.total / 1048576})
            }).collect::<Vec<_>>();
            send(json!({"gpus":rows, "battery":battery, "network":{"down":status.down,"up":status.up}}));
        } else if let Some(cmd) = command(&msg) {
            let _ = media.send(cmd);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn commands_are_bounded() {
        assert_eq!(command(&json!({"op":"seek","at":-3})),Some(media::Cmd::Seek(0.0)));
        assert_eq!(command(&json!({"op":"seek","at":"later"})),None);
        assert_eq!(command(&json!({"op":"write"})),None);
    }
}
