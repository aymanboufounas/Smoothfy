# Widget manifests

Use **Widgets → Import JSON**. Choose the supplied `examples/temperature.json` or make a UTF-8 file like the one below.

```json
{
  "schema": 1,
  "id": "gpu-watts",
  "name": "GPU power",
  "kind": "metric",
  "value": "power",
  "accent": "#F3BD89"
}
```

Activate a widget with its switch. The up arrow moves it earlier on Home. Enabling a fourth replaces the last displayed widget. Developer-supplied manifests live in `island/plugins` and can be rescanned with the refresh icon. Imported widgets have a remove button.

| Kind | Value |
| --- | --- |
| `clock` | A recognized time zone such as `Africa/Casablanca` |
| `metric` | `cpu`, `ram`, `gpu`, `vram`, `temp`, `power` or `fan` |
| `countdown` | An ISO date with time zone, such as `2027-09-01T09:00:00+01:00` |
| `text` | Plain text of up to 100 characters |

The JSON file must be at most 8 KiB. Use a unique lowercase ID of 2–31 characters beginning with a letter. Subsequent characters can be letters, digits or hyphens. Reserve `my-note` for the built-in note. Names can contain up to 30 characters. The accent uses six hexadecimal digits after #. Unknown properties are rejected. The plugin interface cannot call command lines, access files, run JavaScript, contact remote services or approve an edit.
