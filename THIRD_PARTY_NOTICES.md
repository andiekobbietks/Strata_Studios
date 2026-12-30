# Third-Party Software and Source Reuse Notices

Status: inventory only. No source code from the projects below has been copied into Strata Studio by this change.

| Project | Repository | Observed licence | Planned treatment |
|---|---|---|---|
| Yjs | https://github.com/yjs/yjs | MIT (checked-in LICENSE) | Reference initially; preserve copyright and licence text if source is later incorporated |
| Travels | https://github.com/mutativejs/travels | MIT | Candidate dependency or selective adaptation after API/dependency review |
| idb-vfs | https://github.com/cttricks/idb-vfs | Apache-2.0 | Reference or selective adaptation; preserve NOTICE/copyright and include Apache-2.0 licence text if incorporated |
| StateKeeper | https://github.com/ersinkoc/StateKeeper | MIT | Reference initially |
| Spor | https://github.com/emprcl/spor | MIT | Reference initially |

## Important

This inventory is not a legal opinion and does not establish that every transitive dependency is compatible. Before copying code, record the exact upstream commit, file path, author/copyright notice, licence, modifications and destination. Re-check any NOTICE files and file-level licensing. Dependencies should be added through the package manager with lockfile changes and a complete dependency licence review.

Strata Studio currently has no root LICENSE file on the inspected default branch. Do not assume that its source is open source or that third-party licences automatically grant rights to relicense Strata's own code. Choose and add a project licence deliberately before publishing an SDK.
