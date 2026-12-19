# Collection reference

Loaded 85 Mongoose models. This catalogue describes source definitions, not actual Atlas records or deployed indexes. Hidden fields must also be excluded when building responses from newly created documents. See [architecture](ARCHITECTURE.md) for the core ER diagram.

## Activity · `activities`

| Field | Type | Schema notes |
|---|---|---|
| `actor` | ObjectId | ref User |
| `method` | String |  |
| `module` | String |  |
| `route` | String |  |
| `status` | Number |  |
| `exportFormat` | String |  |
| `signature` | String | hidden by default |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "actor": 1,
      "createdAt": -1
    },
    {}
  ],
  [
    {
      "module": 1,
      "createdAt": -1
    },
    {}
  ]
]
```

## AnnualLeavePolicy · `annualleavepolicies`

| Field | Type | Schema notes |
|---|---|---|
| `year` | Number |  |
| `limits` | Mixed |  |
| `updatedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "year": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Article · `articles`

| Field | Type | Schema notes |
|---|---|---|
| `title` | String |  |
| `body` | String |  |
| `archivedAt` | Date |  |
| `archivedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[]
```

## AssetAllocation · `assetallocations`

| Field | Type | Schema notes |
|---|---|---|
| `assetId` | String | required |
| `assetName` | String | required |
| `category` | String | required |
| `vendor` | String |  |
| `location` | String |  |
| `purchaseDate` | Date |  |
| `warranty` | Date |  |
| `inventoryDepartment` | String |  |
| `serialNumber` | String |  |
| `brand` | String |  |
| `model` | String |  |
| `condition` | String |  |
| `status` | String |  |
| `employee` | ObjectId | ref User |
| `onboarding` | ObjectId | ref Onboarding |
| `allocatedBy` | ObjectId | ref User |
| `allocationDate` | Date |  |
| `requiredAcknowledgement` | Boolean |  |
| `mandatory` | Boolean |  |
| `acknowledgedAt` | Date |  |
| `exitReturn.offboarding` | ObjectId | ref Offboarding |
| `exitReturn.returnedAt` | Date |  |
| `exitReturn.acceptedBy` | ObjectId | ref User |
| `exitReturn.conditionAtReturn` | String |  |
| `exitReturn.remarks` | String |  |
| `exitReturn.evidenceFiles` | Array | ref ExitFile |
| `remarks` | String |  |
| `active` | Boolean |  |
| `history` | Array |  |
| `history[].employee` | ObjectId | ref User |
| `history[].status` | String | required |
| `history[].actor` | ObjectId | required, ref User |
| `history[].remarks` | String |  |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "assetId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "onboarding": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "exitReturn.offboarding": 1,
      "status": 1
    },
    {}
  ]
]
```

## Attendance · `attendances`

| Field | Type | Schema notes |
|---|---|---|
| `roster` | ObjectId | ref Roster |
| `halfLeave` | String |  |
| `workMode` | String |  |
| `holiday` | Boolean |  |
| `scheduledEnd` | Date |  |
| `overtimeThreshold` | Number |  |
| `overtimeMinutes` | Number |  |
| `earlyMinutes` | Number |  |
| `employee` | ObjectId | required, ref User |
| `date` | String | required |
| `checkIn` | Date | required |
| `checkOut` | Date |  |
| `breakStart` | Date |  |
| `breakSeconds` | Number |  |
| `workingSeconds` | Number |  |
| `status` | String |  |
| `isLate` | Boolean |  |
| `lateMinutes` | Number |  |
| `isOpen` | Boolean |  |
| `leaveRequest` | ObjectId | ref Leave |
| `remarks` | String |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "date": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "isOpen": true
      }
    }
  ]
]
```

## AttendanceCorrection · `attendancecorrections`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `deviceEvent` | String |  |
| `importedBy` | ObjectId | ref User |
| `employeeId` | String |  |
| `department` | String |  |
| `date` | String |  |
| `checkIn` | Date |  |
| `checkOut` | Date |  |
| `breakSeconds` | Number |  |
| `reason` | String |  |
| `status` | String |  |
| `reviewer` | ObjectId | ref User |
| `decision` | String |  |
| `before` | Mixed |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "deviceEvent": 1
    },
    {
      "unique": true,
      "sparse": true
    }
  ],
  [
    {
      "employee": 1,
      "date": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "status": "Pending"
      }
    }
  ]
]
```

## Candidate · `candidates`

| Field | Type | Schema notes |
|---|---|---|
| `candidateId` | String | required |
| `name` | String | required |
| `email` | String | required |
| `phone` | String | required |
| `location` | String |  |
| `currentCompany` | String |  |
| `experience` | Number |  |
| `education` | String |  |
| `skills` | Array |  |
| `currentSalary` | Number |  |
| `expectedSalary` | Number |  |
| `noticePeriod` | String |  |
| `linkedInUrl` | String |  |
| `portfolioUrl` | String |  |
| `photo` | String |  |
| `resume.filename` | String |  |
| `resume.contentType` | String |  |
| `resume.size` | Number |  |
| `resume.data` | Buffer | hidden by default |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "candidateId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "email": 1
    },
    {
      "unique": true
    }
  ]
]
```

## CelebrationConsent · `celebrationconsents`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `visible` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1
    },
    {
      "unique": true
    }
  ]
]
```

## CompanyPolicy · `companypolicies`

| Field | Type | Schema notes |
|---|---|---|
| `title` | String | required |
| `description` | String |  |
| `active` | Boolean |  |
| `mandatoryForOnboarding` | Boolean |  |
| `currentVersion` | Number |  |
| `versions` | Array |  |
| `versions[].version` | Number | required |
| `versions[].content` | String |  |
| `versions[].attachmentKey` | String |  |
| `versions[].attachmentName` | String |  |
| `versions[].effectiveDate` | Date | required |
| `versions[].createdBy` | ObjectId | required, ref User |
| `versions[].createdAt` | Date |  |
| `versions[].releaseNote` | String |  |
| `versions[]._id` | ObjectId |  |
| `createdBy` | ObjectId | required, ref User |
| `updatedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "active": 1,
      "mandatoryForOnboarding": 1
    },
    {}
  ]
]
```

## Conversation · `conversations`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `messages` | Array |  |
| `messages[].question` | String |  |
| `messages[].reply` | String |  |
| `messages[].mode` | String |  |
| `messages[].intent` | String |  |
| `messages[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Counter · `counters`

| Field | Type | Schema notes |
|---|---|---|
| `_id` | String | required |
| `sequence` | Number |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[]
```

## DataRequest · `datarequests`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `employeeId` | String |  |
| `kind` | String |  |
| `details` | String |  |
| `decision` | String |  |
| `reviewer` | ObjectId | ref User |
| `status` | String |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[]
```

## Department · `departments`

| Field | Type | Schema notes |
|---|---|---|
| `name` | String | required |
| `description` | String |  |
| `head` | ObjectId | ref User |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "name": 1
    },
    {
      "unique": true
    }
  ]
]
```

## DocumentRequirement · `documentrequirements`

| Field | Type | Schema notes |
|---|---|---|
| `category` | String | required |
| `department` | String |  |
| `dueWithinDays` | Number |  |
| `active` | Boolean |  |
| `updatedBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "category": 1,
      "department": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "active": 1,
      "department": 1
    },
    {}
  ]
]
```

## DocumentRetentionPolicy · `documentretentionpolicies`

| Field | Type | Schema notes |
|---|---|---|
| `category` | String | required |
| `retentionDays` | Number | required |
| `active` | Boolean |  |
| `updatedBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "category": 1
    },
    {
      "unique": true
    }
  ]
]
```

## EmployeeBankDetails · `employeebankdetails`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `onboarding` | ObjectId | required, ref Onboarding |
| `accountHolderName` | String | required, hidden by default |
| `bankName` | String | required, hidden by default |
| `encryptedAccountNumber` | String | required, hidden by default |
| `iv` | String | required, hidden by default |
| `authTag` | String | required, hidden by default |
| `lastFour` | String | required, hidden by default |
| `ifscCode` | String | required, hidden by default |
| `branchName` | String | hidden by default |
| `accountType` | String | required, hidden by default |
| `supportingDocument` | ObjectId | hidden by default, ref EmployeeDocument |
| `status` | String |  |
| `verifiedBy` | ObjectId | ref User |
| `verifiedAt` | Date |  |
| `verificationRemarks` | String |  |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].actor` | ObjectId | required, ref User |
| `history[].remarks` | String |  |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "onboarding": 1,
      "status": 1
    },
    {}
  ]
]
```

## EmployeeDocument · `employeedocuments`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `onboarding` | ObjectId | required, ref Onboarding |
| `category` | String | required |
| `required` | Boolean |  |
| `expiryDate` | Date |  |
| `status` | String |  |
| `currentVersion` | Number |  |
| `versions` | Array |  |
| `versions[].storageKey` | String | required |
| `versions[].originalName` | String | required |
| `versions[].mimeType` | String | required |
| `versions[].size` | Number | required |
| `versions[].uploadedBy` | ObjectId | required, ref User |
| `versions[].uploadedAt` | Date |  |
| `versions[].expiryDate` | Date |  |
| `versions[].status` | String |  |
| `versions[].verifiedBy` | ObjectId | ref User |
| `versions[].verifiedAt` | Date |  |
| `versions[].remarks` | String |  |
| `versions[]._id` | ObjectId |  |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].actor` | ObjectId | required, ref User |
| `history[].reason` | String |  |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "onboarding": 1,
      "category": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "status": 1
    },
    {}
  ]
]
```

## EngagementPost · `engagementposts`

| Field | Type | Schema notes |
|---|---|---|
| `kind` | String | required |
| `body` | String |  |
| `author` | String |  |
| `recipient` | String |  |
| `nominee` | ObjectId | ref User |
| `nominatedBy` | ObjectId | ref User |
| `reviewedBy` | ObjectId | ref User |
| `declined` | Boolean |  |
| `date` | String |  |
| `approved` | Boolean |  |
| `closed` | Boolean |  |
| `registered` | Array | ref User |
| `voters` | Array |  |
| `total` | Number |  |
| `net` | Number |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[]
```

## ExitClearance · `exitclearances`

| Field | Type | Schema notes |
|---|---|---|
| `offboarding` | ObjectId | required, ref Offboarding |
| `employee` | ObjectId | required, ref User |
| `items` | Array |  |
| `items[].name` | String | required |
| `items[].department` | String | required |
| `items[].responsibleRole` | String | required |
| `items[].responsibleUser` | ObjectId | ref User |
| `items[].required` | Boolean |  |
| `items[].dueDate` | String |  |
| `items[].status` | String |  |
| `items[].remarks` | String |  |
| `items[].evidenceFiles` | Array | ref ExitFile |
| `items[].completedBy` | ObjectId | ref User |
| `items[].completedAt` | Date |  |
| `items[].history` | Array |  |
| `items[].history[].actor` | ObjectId | required, ref User |
| `items[].history[].fromStatus` | String |  |
| `items[].history[].toStatus` | String | required |
| `items[].history[].remarks` | String |  |
| `items[].history[].createdAt` | Date |  |
| `items[].history[]._id` | ObjectId |  |
| `items[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "offboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1
    },
    {}
  ]
]
```

## ExitDocument · `exitdocuments`

| Field | Type | Schema notes |
|---|---|---|
| `offboarding` | ObjectId | required, ref Offboarding |
| `employee` | ObjectId | required, ref User |
| `documentType` | String | required |
| `version` | Number | required |
| `status` | String |  |
| `contentSnapshot` | Mixed | required |
| `approvedBy` | ObjectId | ref User |
| `approvedAt` | Date |  |
| `issuedBy` | ObjectId | ref User |
| `issuedAt` | Date |  |
| `revokedBy` | ObjectId | ref User |
| `revokedAt` | Date |  |
| `revocationReason` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "offboarding": 1
    },
    {}
  ],
  [
    {
      "employee": 1
    },
    {}
  ],
  [
    {
      "offboarding": 1,
      "documentType": 1,
      "version": 1
    },
    {
      "unique": true
    }
  ]
]
```

## ExitFile · `exitfiles`

| Field | Type | Schema notes |
|---|---|---|
| `offboarding` | ObjectId | required, ref Offboarding |
| `employee` | ObjectId | required, ref User |
| `category` | String | required |
| `originalName` | String | required |
| `storedName` | String | required |
| `mimeType` | String | required |
| `size` | Number | required |
| `uploadedBy` | ObjectId | required, ref User |
| `relatedRecord` | ObjectId |  |
| `relatedItem` | ObjectId |  |
| `active` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "offboarding": 1
    },
    {}
  ],
  [
    {
      "employee": 1
    },
    {}
  ],
  [
    {
      "storedName": 1
    },
    {
      "unique": true
    }
  ]
]
```

## ExitInterview · `exitinterviews`

| Field | Type | Schema notes |
|---|---|---|
| `offboarding` | ObjectId | required, ref Offboarding |
| `employee` | ObjectId | required, ref User |
| `interviewer` | ObjectId | ref User |
| `scheduledAt` | Date |  |
| `endsAt` | Date |  |
| `durationMinutes` | Number |  |
| `timezone` | String |  |
| `status` | String |  |
| `mode` | String |  |
| `meetingLink` | String |  |
| `location` | String |  |
| `notes` | String |  |
| `employeeConsent` | Boolean |  |
| `responses` | Array |  |
| `responses[].question` | String | required |
| `responses[].category` | String |  |
| `responses[].required` | Boolean |  |
| `responses[].answer` | String |  |
| `responses[]._id` | ObjectId |  |
| `confidentialNotes` | String |  |
| `completedAt` | Date |  |
| `completedBy` | ObjectId | ref User |
| `history` | Array |  |
| `history[].actor` | ObjectId | required, ref User |
| `history[].action` | String | required |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "offboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1
    },
    {}
  ],
  [
    {
      "scheduledAt": 1,
      "interviewer": 1,
      "status": 1
    },
    {}
  ]
]
```

## Expense · `expenses`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `employeeId` | String |  |
| `department` | String |  |
| `kind` | String | required |
| `category` | String |  |
| `date` | String |  |
| `paise` | Number |  |
| `currency` | String |  |
| `purpose` | String |  |
| `center` | String |  |
| `file.key` | String |  |
| `file.originalName` | String |  |
| `file.mimeType` | String |  |
| `file.size` | Number |  |
| `receipts` | Array |  |
| `receipts[].key` | String |  |
| `receipts[].originalName` | String |  |
| `receipts[].mimeType` | String |  |
| `receipts[].size` | Number |  |
| `receipts[]._id` | ObjectId |  |
| `payrollMonth` | String |  |
| `fingerprint` | String |  |
| `reservation` | String | hidden by default |
| `duplicate` | Boolean |  |
| `status` | String |  |
| `manager` | ObjectId | ref User |
| `reference` | String |  |
| `payroll` | ObjectId | ref Payroll |
| `history` | Array |  |
| `history[].action` | String |  |
| `history[].note` | String |  |
| `history[].author` | String |  |
| `history[].at` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "reservation": 1
    },
    {
      "unique": true,
      "sparse": true
    }
  ],
  [
    {
      "employee": 1,
      "date": 1
    },
    {}
  ],
  [
    {
      "fingerprint": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "status": "Reimbursed"
      }
    }
  ],
  [
    {
      "reference": 1
    },
    {
      "unique": true,
      "sparse": true
    }
  ]
]
```

## ExpenseLimit · `expenselimits`

| Field | Type | Schema notes |
|---|---|---|
| `category` | String |  |
| `paise` | Number |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "category": 1
    },
    {
      "unique": true
    }
  ]
]
```

## FederatedAttempt · `federatedattempts`

| Field | Type | Schema notes |
|---|---|---|
| `_id` | String |  |
| `provider` | String |  |
| `state` | String |  |
| `nonce` | String |  |
| `verifier` | String |  |
| `employee` | String |  |
| `expires` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "expires": 1
    },
    {
      "expireAfterSeconds": 0
    }
  ]
]
```

## FinalSettlement · `finalsettlements`

| Field | Type | Schema notes |
|---|---|---|
| `offboarding` | ObjectId | required, ref Offboarding |
| `employee` | ObjectId | required, ref User |
| `currency` | String |  |
| `lineItems` | Array |  |
| `lineItems[].description` | String | required |
| `lineItems[].kind` | String | required |
| `lineItems[].amountPaise` | Number | required |
| `lineItems[].source` | String |  |
| `lineItems[].sourceReference` | String |  |
| `lineItems[].notes` | String |  |
| `lineItems[].enteredBy` | ObjectId | required, ref User |
| `lineItems[].enteredAt` | Date |  |
| `lineItems[]._id` | ObjectId |  |
| `grossEarningsPaise` | Number |  |
| `totalDeductionsPaise` | Number |  |
| `netSettlementPaise` | Number |  |
| `status` | String |  |
| `employeeVisible` | Boolean |  |
| `approval.approvedBy` | ObjectId | ref User |
| `approval.approvedAt` | Date |  |
| `approval.comments` | String |  |
| `paymentRecord.recordedBy` | ObjectId | ref User |
| `paymentRecord.recordedAt` | Date |  |
| `paymentRecord.reference` | String |  |
| `paymentRecord.notes` | String |  |
| `dispute.raisedBy` | ObjectId | ref User |
| `dispute.raisedAt` | Date |  |
| `dispute.comments` | String |  |
| `dispute.resolution` | String |  |
| `dispute.resolvedBy` | ObjectId | ref User |
| `dispute.resolvedAt` | Date |  |
| `auditHistory` | Array |  |
| `auditHistory[].actor` | ObjectId | required, ref User |
| `auditHistory[].action` | String | required |
| `auditHistory[].details` | String |  |
| `auditHistory[].createdAt` | Date |  |
| `auditHistory[]._id` | ObjectId |  |
| `updatedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "offboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1
    },
    {}
  ]
]
```

## Holiday · `holidays`

| Field | Type | Schema notes |
|---|---|---|
| `kind` | String |  |
| `date` | String |  |
| `title` | String |  |
| `department` | String |  |
| `region` | String |  |
| `eligibleIds` | Array |  |
| `archived` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "date": 1,
      "title": 1,
      "department": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "archived": false
      }
    }
  ]
]
```

## HolidayDelivery · `holidaydeliveries`

| Field | Type | Schema notes |
|---|---|---|
| `key` | String |  |
| `actor` | ObjectId | ref User |
| `status` | String |  |
| `destination` | String |  |
| `holiday` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "key": 1
    },
    {
      "unique": true
    }
  ]
]
```

## InventoryEvidence · `inventoryevidences`

| Field | Type | Schema notes |
|---|---|---|
| `asset` | ObjectId | required, ref AssetAllocation |
| `author` | ObjectId | ref User |
| `kind` | String |  |
| `file.key` | String |  |
| `file.originalName` | String |  |
| `file.mimeType` | String |  |
| `file.size` | Number |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "asset": 1
    },
    {}
  ]
]
```

## JobOpening · `jobopenings`

| Field | Type | Schema notes |
|---|---|---|
| `jobId` | String | required |
| `title` | String | required |
| `department` | ObjectId | required, ref Department |
| `hiringManager` | ObjectId | required, ref User |
| `description` | String | required |
| `requiredSkills` | Array |  |
| `minimumExperience` | Number |  |
| `maximumExperience` | Number |  |
| `minimumSalary` | Number |  |
| `maximumSalary` | Number |  |
| `location` | String | required |
| `workplace` | String |  |
| `employmentType` | String |  |
| `vacancies` | Number |  |
| `applicationDeadline` | Date | required |
| `status` | String |  |
| `managerApproval` | String |  |
| `managerApprovedBy` | ObjectId | ref User |
| `managerApprovedAt` | Date |  |
| `approvalStatus` | String |  |
| `approvedBy` | ObjectId | ref User |
| `approvedAt` | Date |  |
| `approvalComment` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `archivedAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "jobId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "status": 1,
      "department": 1,
      "createdAt": -1
    },
    {}
  ]
]
```

## KnowledgeTransfer · `knowledgetransfers`

| Field | Type | Schema notes |
|---|---|---|
| `offboarding` | ObjectId | required, ref Offboarding |
| `employee` | ObjectId | required, ref User |
| `items` | Array |  |
| `items[].title` | String | required |
| `items[].description` | String |  |
| `items[].knowledgeArea` | String |  |
| `items[].receivingEmployee` | ObjectId | ref User |
| `items[].dueDate` | String |  |
| `items[].status` | String |  |
| `items[].completionNotes` | String |  |
| `items[].documentFiles` | Array | ref ExitFile |
| `items[].taskReassignments` | Array |  |
| `items[].taskReassignments[].task` | ObjectId | required, ref Task |
| `items[].taskReassignments[].previousAssignee` | ObjectId | required, ref User |
| `items[].taskReassignments[].newAssignee` | ObjectId | required, ref User |
| `items[].taskReassignments[].approvedBy` | ObjectId | required, ref User |
| `items[].taskReassignments[].approvedAt` | Date |  |
| `items[].taskReassignments[]._id` | ObjectId |  |
| `items[].history` | Array |  |
| `items[].history[].actor` | ObjectId | required, ref User |
| `items[].history[].action` | String | required |
| `items[].history[].comments` | String |  |
| `items[].history[].createdAt` | Date |  |
| `items[].history[]._id` | ObjectId |  |
| `items[]._id` | ObjectId |  |
| `employeeAcknowledgedAt` | Date |  |
| `managerAcceptedAt` | Date |  |
| `managerAcceptedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "offboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1
    },
    {}
  ]
]
```

## LearningAssignmentSubmission · `learningassignmentsubmissions`

| Field | Type | Schema notes |
|---|---|---|
| `enrollment` | ObjectId | required, ref LearningEnrollment |
| `course` | ObjectId | required, ref LearningCourse |
| `employee` | ObjectId | required, ref User |
| `lesson` | ObjectId | required |
| `status` | String |  |
| `revisions` | Array |  |
| `revisions[].text` | String |  |
| `revisions[].fileKey` | String |  |
| `revisions[].fileName` | String |  |
| `revisions[].mimeType` | String |  |
| `revisions[].submittedAt` | Date |  |
| `revisions[].isLate` | Boolean |  |
| `revisions[]._id` | ObjectId |  |
| `marks` | Number |  |
| `feedback` | String |  |
| `gradedBy` | ObjectId | ref User |
| `gradedAt` | Date |  |
| `history` | Array |  |
| `history[].status` | String | required |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].note` | String |  |
| `history[].createdAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "enrollment": 1,
      "lesson": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "course": 1,
      "status": 1,
      "updatedAt": -1
    },
    {}
  ]
]
```

## LearningCertificate · `learningcertificates`

| Field | Type | Schema notes |
|---|---|---|
| `certificateId` | String | required |
| `verificationToken` | String | required, hidden by default |
| `enrollment` | ObjectId | required, ref LearningEnrollment |
| `employee` | ObjectId | required, ref User |
| `course` | ObjectId | required, ref LearningCourse |
| `employeeName` | String | required |
| `courseTitle` | String | required |
| `instructorName` | String |  |
| `durationMinutes` | Number | required |
| `completedAt` | Date | required |
| `expiresAt` | Date |  |
| `status` | String |  |
| `issuedBy` | ObjectId | ref User |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].changedBy` | ObjectId | ref User |
| `history[].note` | String |  |
| `history[].createdAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "certificateId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "verificationToken": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "enrollment": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "completedAt": -1
    },
    {}
  ]
]
```

## LearningCourse · `learningcourses`

| Field | Type | Schema notes |
|---|---|---|
| `courseId` | String | required |
| `title` | String | required |
| `description` | String |  |
| `thumbnailUrl` | String |  |
| `thumbnailKey` | String |  |
| `resources` | Array |  |
| `resources[].name` | String | required |
| `resources[].key` | String | required |
| `resources[].mimeType` | String | required |
| `resources[].size` | Number | required |
| `resources[]._id` | ObjectId |  |
| `category` | String | required |
| `instructorName` | String |  |
| `instructorProfile` | String |  |
| `instructorUser` | ObjectId | ref User |
| `difficulty` | String |  |
| `durationMinutes` | Number | required |
| `objectives` | Array |  |
| `prerequisites` | Array | ref LearningCourse |
| `skillsCovered` | Array |  |
| `assignedDepartments` | Array |  |
| `assignedEmployees` | Array | ref User |
| `enrollmentDeadline` | Date |  |
| `completionDeadline` | Date |  |
| `passingPercentage` | Number |  |
| `mandatory` | Boolean |  |
| `certificateAvailable` | Boolean |  |
| `certificateValidityDays` | Number |  |
| `language` | String |  |
| `status` | String |  |
| `allowSelfEnrollment` | Boolean |  |
| `enrollmentApprovalRequired` | Boolean |  |
| `sequentialLearning` | Boolean |  |
| `modules` | Array |  |
| `modules[].title` | String | required |
| `modules[].description` | String |  |
| `modules[].position` | Number |  |
| `modules[].chapters` | Array |  |
| `modules[].chapters[].title` | String | required |
| `modules[].chapters[].position` | Number |  |
| `modules[].chapters[].lessons` | Array |  |
| `modules[].chapters[].lessons[].title` | String | required |
| `modules[].chapters[].lessons[].type` | String |  |
| `modules[].chapters[].lessons[].description` | String |  |
| `modules[].chapters[].lessons[].content` | String |  |
| `modules[].chapters[].lessons[].videoUrl` | String |  |
| `modules[].chapters[].lessons[].externalUrl` | String |  |
| `modules[].chapters[].lessons[].resources` | Array |  |
| `modules[].chapters[].lessons[].resources[].name` | String | required |
| `modules[].chapters[].lessons[].resources[].key` | String | required |
| `modules[].chapters[].lessons[].resources[].mimeType` | String | required |
| `modules[].chapters[].lessons[].resources[].size` | Number | required |
| `modules[].chapters[].lessons[].resources[]._id` | ObjectId |  |
| `modules[].chapters[].lessons[].durationMinutes` | Number |  |
| `modules[].chapters[].lessons[].mandatory` | Boolean |  |
| `modules[].chapters[].lessons[].position` | Number |  |
| `modules[].chapters[].lessons[].quiz.title` | String |  |
| `modules[].chapters[].lessons[].quiz.instructions` | String |  |
| `modules[].chapters[].lessons[].quiz.passingPercentage` | Number |  |
| `modules[].chapters[].lessons[].quiz.timeLimitMinutes` | Number |  |
| `modules[].chapters[].lessons[].quiz.maximumAttempts` | Number |  |
| `modules[].chapters[].lessons[].quiz.randomizeQuestions` | Boolean |  |
| `modules[].chapters[].lessons[].quiz.randomizeAnswers` | Boolean |  |
| `modules[].chapters[].lessons[].quiz.resultVisibility` | String |  |
| `modules[].chapters[].lessons[].quiz.allowRetake` | Boolean |  |
| `modules[].chapters[].lessons[].quiz.negativeMarking` | Boolean |  |
| `modules[].chapters[].lessons[].quiz.deadline` | Date |  |
| `modules[].chapters[].lessons[].quiz.questions` | Array |  |
| `modules[].chapters[].lessons[].quiz.questions[].prompt` | String | required |
| `modules[].chapters[].lessons[].quiz.questions[].type` | String | required |
| `modules[].chapters[].lessons[].quiz.questions[].options` | Array |  |
| `modules[].chapters[].lessons[].quiz.questions[].correctOptions` | Array |  |
| `modules[].chapters[].lessons[].quiz.questions[].correctText` | String | hidden by default |
| `modules[].chapters[].lessons[].quiz.questions[].explanation` | String | hidden by default |
| `modules[].chapters[].lessons[].quiz.questions[].marks` | Number |  |
| `modules[].chapters[].lessons[].quiz.questions[]._id` | ObjectId |  |
| `modules[].chapters[].lessons[].assignment` | Embedded |  |
| `modules[].chapters[].lessons[].assignment.title` | String |  |
| `modules[].chapters[].lessons[].assignment.instructions` | String |  |
| `modules[].chapters[].lessons[].assignment.dueDate` | Date |  |
| `modules[].chapters[].lessons[].assignment.maximumMarks` | Number |  |
| `modules[].chapters[].lessons[].assignment.allowedTypes` | Array |  |
| `modules[].chapters[].lessons[].assignment.allowedExtensions` | Array |  |
| `modules[].chapters[].lessons[].assignment.allowLateSubmission` | Boolean |  |
| `modules[].chapters[].lessons[].assignment.allowResubmission` | Boolean |  |
| `modules[].chapters[].lessons[].assignment.required` | Boolean |  |
| `modules[].chapters[].lessons[].liveSession` | ObjectId | ref LearningSession |
| `modules[].chapters[].lessons[]._id` | ObjectId |  |
| `modules[].chapters[].lessons[].createdAt` | Date |  |
| `modules[].chapters[].lessons[].updatedAt` | Date |  |
| `modules[].chapters[]._id` | ObjectId |  |
| `modules[]._id` | ObjectId |  |
| `createdBy` | ObjectId | required, ref User |
| `updatedBy` | ObjectId | ref User |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].createdAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "courseId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "status": 1,
      "category": 1,
      "createdAt": -1
    },
    {}
  ],
  [
    {
      "assignedDepartments": 1,
      "status": 1
    },
    {}
  ]
]
```

## LearningEnrollment · `learningenrollments`

| Field | Type | Schema notes |
|---|---|---|
| `course` | ObjectId | required, ref LearningCourse |
| `employee` | ObjectId | required, ref User |
| `assignedBy` | ObjectId | ref User |
| `status` | String |  |
| `dueDate` | Date |  |
| `progressPercentage` | Number |  |
| `startedAt` | Date |  |
| `lastActivityAt` | Date |  |
| `completedAt` | Date |  |
| `lessonProgress` | Array |  |
| `lessonProgress[].lesson` | ObjectId | required |
| `lessonProgress[].completedAt` | Date |  |
| `lessonProgress[].playbackPositionSeconds` | Number |  |
| `lessonProgress[].spentSeconds` | Number |  |
| `lessonProgress[].lastPlaybackAt` | Date |  |
| `lessonProgress[].bookmarked` | Boolean |  |
| `lessonProgress[].notes` | String |  |
| `history` | Array |  |
| `history[].status` | String | required |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].note` | String |  |
| `history[].createdAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "course": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "course": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "employee": 1,
      "dueDate": 1,
      "status": 1
    },
    {}
  ]
]
```

## LearningFeedback · `learningfeedbacks`

| Field | Type | Schema notes |
|---|---|---|
| `course` | ObjectId | required, ref LearningCourse |
| `employee` | ObjectId | required, hidden by default, ref User |
| `anonymous` | Boolean |  |
| `courseRating` | Number | required |
| `instructorRating` | Number | required |
| `contentRating` | Number | required |
| `experienceRating` | Number | required |
| `comment` | String |  |
| `suggestions` | String |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "course": 1,
      "employee": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "course": 1,
      "createdAt": -1
    },
    {}
  ]
]
```

## LearningPath · `learningpaths`

| Field | Type | Schema notes |
|---|---|---|
| `title` | String | required |
| `description` | String |  |
| `skills` | Array |  |
| `courses` | Array |  |
| `courses[].course` | ObjectId | required, ref LearningCourse |
| `courses[].position` | Number | required |
| `courses[].prerequisites` | Array | ref LearningCourse |
| `assignedDepartments` | Array |  |
| `active` | Boolean |  |
| `createdBy` | ObjectId | required, ref User |
| `updatedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "active": 1,
      "title": 1
    },
    {}
  ]
]
```

## LearningPathAssignment · `learningpathassignments`

| Field | Type | Schema notes |
|---|---|---|
| `path` | ObjectId | required, ref LearningPath |
| `employee` | ObjectId | required, ref User |
| `assignedBy` | ObjectId | required, ref User |
| `deadline` | Date |  |
| `active` | Boolean |  |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].createdAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "path": 1,
      "employee": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "active": 1,
      "deadline": 1
    },
    {}
  ]
]
```

## LearningProfile · `learningprofiles`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `interests` | Array |  |
| `selectedSkills` | Array |  |
| `bookmarks` | Array | ref LearningCourse |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1
    },
    {
      "unique": true
    }
  ]
]
```

## LearningQuizAttempt · `learningquizattempts`

| Field | Type | Schema notes |
|---|---|---|
| `enrollment` | ObjectId | required, ref LearningEnrollment |
| `course` | ObjectId | required, ref LearningCourse |
| `employee` | ObjectId | required, ref User |
| `lesson` | ObjectId | required |
| `attemptNumber` | Number | required |
| `status` | String |  |
| `startedAt` | Date | required |
| `expiresAt` | Date |  |
| `submittedAt` | Date |  |
| `questionSnapshot` | Array | required |
| `questionSnapshot[].question` | ObjectId | required |
| `questionSnapshot[].prompt` | String | required |
| `questionSnapshot[].type` | String | required |
| `questionSnapshot[].options` | Array |  |
| `questionSnapshot[].correctOptions` | Array |  |
| `questionSnapshot[].correctText` | String |  |
| `questionSnapshot[].explanation` | String |  |
| `questionSnapshot[].marks` | Number | required |
| `responses` | Array |  |
| `responses[].question` | ObjectId | required |
| `responses[].answer` | Mixed |  |
| `responses[].markedForReview` | Boolean |  |
| `score` | Number |  |
| `totalMarks` | Number |  |
| `percentage` | Number |  |
| `passed` | Boolean |  |
| `manualGradingRequired` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "enrollment": 1,
      "lesson": 1,
      "attemptNumber": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "course": 1,
      "lesson": 1,
      "createdAt": -1
    },
    {}
  ]
]
```

## LearningSession · `learningsessions`

| Field | Type | Schema notes |
|---|---|---|
| `title` | String | required |
| `description` | String |  |
| `type` | String |  |
| `instructor` | ObjectId | ref User |
| `instructorName` | String |  |
| `course` | ObjectId | ref LearningCourse |
| `startAt` | Date | required |
| `endAt` | Date | required |
| `timezone` | String |  |
| `format` | String |  |
| `meetingLink` | String |  |
| `location` | String |  |
| `capacity` | Number |  |
| `departments` | Array |  |
| `participants` | Array |  |
| `participants[].employee` | ObjectId | required, ref User |
| `participants[].status` | String |  |
| `participants[].feedbackRating` | Number |  |
| `participants[].feedbackComment` | String |  |
| `status` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "startAt": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "participants.employee": 1,
      "startAt": 1
    },
    {}
  ]
]
```

## Leave · `leaves`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `leaveType` | String | required |
| `startDate` | String | required |
| `endDate` | String | required |
| `workingDates` | Array | required |
| `portion` | String |  |
| `totalDays` | Number | required |
| `year` | Number | required |
| `reason` | String | required |
| `status` | String |  |
| `assignedManager` | ObjectId | ref User |
| `managerApprovedBy` | ObjectId | ref User |
| `reviewedBy` | ObjectId | ref User |
| `reviewedAt` | Date |  |
| `reviewComment` | String |  |
| `cancelledAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "year": 1,
      "status": 1
    },
    {}
  ]
]
```

## LeaveCreditEntry · `leavecreditentries`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `employeeId` | String |  |
| `year` | Number |  |
| `type` | String |  |
| `action` | String |  |
| `days` | Number |  |
| `reference` | String |  |
| `actor` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "reference": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "year": 1
    },
    {}
  ]
]
```

## LeaveCreditRule · `leavecreditrules`

| Field | Type | Schema notes |
|---|---|---|
| `year` | Number |  |
| `type` | String |  |
| `monthly` | Number |  |
| `carryCap` | Number |  |
| `cashCap` | Number |  |
| `actor` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "year": 1,
      "type": 1
    },
    {
      "unique": true
    }
  ]
]
```

## LockerGrant · `lockergrants`

| Field | Type | Schema notes |
|---|---|---|
| `_id` | String |  |
| `owner` | ObjectId | ref User |
| `verifier` | String |  |
| `expires` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "expires": 1
    },
    {
      "expireAfterSeconds": 0
    }
  ]
]
```

## LoginChallenge · `loginchallenges`

| Field | Type | Schema notes |
|---|---|---|
| `_id` | String |  |
| `digest` | Buffer |  |
| `expires` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "expires": 1
    },
    {
      "expireAfterSeconds": 0
    }
  ]
]
```

## ManagedDocument · `manageddocuments`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `uploadedBy` | ObjectId | required, ref User |
| `title` | String | required |
| `category` | String | required |
| `folder` | String |  |
| `description` | String |  |
| `tags` | Array |  |
| `visibility` | String |  |
| `sharedWith` | Array | ref User |
| `department` | String |  |
| `expiryDate` | Date |  |
| `retentionUntil` | Date |  |
| `legalHold` | Boolean |  |
| `verificationStatus` | String |  |
| `verification.reviewedBy` | ObjectId | ref User |
| `verification.reviewedAt` | Date |  |
| `verification.remarks` | String |  |
| `verificationHistory` | Array |  |
| `verificationHistory[].status` | String | required |
| `verificationHistory[].reviewedBy` | ObjectId | required, ref User |
| `verificationHistory[].remarks` | String |  |
| `verificationHistory[].reviewedAt` | Date |  |
| `verificationHistory[]._id` | ObjectId |  |
| `currentVersion` | Number |  |
| `versions` | Array | required |
| `versions[].version` | Number | required |
| `versions[].storageKey` | String | required |
| `versions[].originalName` | String | required |
| `versions[].mimeType` | String | required |
| `versions[].size` | Number | required |
| `versions[].uploadedBy` | ObjectId | required, ref User |
| `versions[].uploadedAt` | Date |  |
| `versions[]._id` | ObjectId |  |
| `starredBy` | Array | ref User |
| `accessHistory` | Array |  |
| `accessHistory[].actor` | ObjectId | required, ref User |
| `accessHistory[].action` | String | required |
| `accessHistory[].version` | Number | required |
| `accessHistory[].accessedAt` | Date |  |
| `accessHistory[]._id` | ObjectId |  |
| `holdHistory` | Array |  |
| `holdHistory[].actor` | ObjectId | required, ref User |
| `holdHistory[].held` | Boolean | required |
| `holdHistory[].reference` | String | required |
| `holdHistory[].at` | Date |  |
| `holdHistory[]._id` | ObjectId |  |
| `archivedAt` | Date |  |
| `archivedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1
    },
    {}
  ],
  [
    {
      "category": 1
    },
    {}
  ],
  [
    {
      "visibility": 1
    },
    {}
  ],
  [
    {
      "expiryDate": 1
    },
    {}
  ],
  [
    {
      "retentionUntil": 1
    },
    {}
  ],
  [
    {
      "verificationStatus": 1
    },
    {}
  ],
  [
    {
      "archivedAt": 1
    },
    {}
  ],
  [
    {
      "employee": 1,
      "category": 1,
      "createdAt": -1
    },
    {}
  ],
  [
    {
      "visibility": 1,
      "department": 1,
      "createdAt": -1
    },
    {}
  ],
  [
    {
      "sharedWith": 1,
      "createdAt": -1
    },
    {}
  ],
  [
    {
      "archivedAt": 1,
      "createdAt": -1
    },
    {}
  ]
]
```

## Notification · `notifications`

| Field | Type | Schema notes |
|---|---|---|
| `recipient` | ObjectId | required, ref User |
| `category` | String | required |
| `event` | String | required |
| `message` | String | required |
| `readAt` | Date |  |
| `archived` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "recipient": 1,
      "event": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "recipient": 1,
      "archived": 1,
      "createdAt": -1
    },
    {}
  ]
]
```

## NotificationCheckpoint · `notificationcheckpoints`

| Field | Type | Schema notes |
|---|---|---|
| `_id` | String |  |
| `through` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[]
```

## NotificationPreferences · `notificationpreferences`

| Field | Type | Schema notes |
|---|---|---|
| `recipient` | ObjectId | required, ref User |
| `muted` | Array |  |
| `browser` | Boolean |  |
| `emailPreview` | Boolean |  |
| `emailDelivery` | Boolean |  |
| `_id` | ObjectId |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "recipient": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Offboarding · `offboardings`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `employeeSnapshot.name` | String | required |
| `employeeSnapshot.employeeId` | String |  |
| `employeeSnapshot.email` | String | required |
| `employeeSnapshot.department` | String |  |
| `employeeSnapshot.designation` | String |  |
| `employeeSnapshot.employmentType` | String |  |
| `employeeSnapshot.joiningDate` | Date |  |
| `reportingManager` | ObjectId | ref User |
| `exitType` | String | required |
| `reason` | String | required |
| `remarks` | String |  |
| `resignationDate` | String | required |
| `status` | String |  |
| `active` | Boolean |  |
| `notice` | Embedded |  |
| `notice.ruleId` | ObjectId |  |
| `notice.calendarType` | String |  |
| `notice.noticeDays` | Number |  |
| `notice.countStartDate` | Boolean |  |
| `notice.nonWorkingWeekdays` | Array |  |
| `notice.holidayDates` | Array |  |
| `notice.noticeStartDate` | String |  |
| `notice.proposedLastWorkingDate` | String |  |
| `notice.confirmedLastWorkingDate` | String |  |
| `notice.managerRecommendedDate` | String |  |
| `notice.managerRecommendation` | String |  |
| `notice.overrideReason` | String |  |
| `notice.earlyReleaseRequested` | Boolean |  |
| `notice.earlyReleaseRequestedBy` | ObjectId | ref User |
| `notice.earlyReleaseRequestedAt` | Date |  |
| `notice.earlyReleaseReason` | String |  |
| `notice.statusBeforeEarlyRelease` | String |  |
| `notice.buyoutRequested` | Boolean |  |
| `notice.buyoutReason` | String |  |
| `notice.buyoutDecision` | String |  |
| `notice.buyoutDecisionBy` | ObjectId | ref User |
| `notice.buyoutDecisionAt` | Date |  |
| `notice.earlyReleaseDecision` | String |  |
| `notice.decisionBy` | ObjectId | ref User |
| `notice.decisionAt` | Date |  |
| `handoverInformation` | String |  |
| `resignationLetterFile` | ObjectId | ref ExitFile |
| `managerDecision.status` | String |  |
| `managerDecision.comments` | String |  |
| `managerDecision.decidedBy` | ObjectId | ref User |
| `managerDecision.decidedAt` | Date |  |
| `managerReviewBypass.reason` | String |  |
| `managerReviewBypass.decidedBy` | ObjectId | ref User |
| `managerReviewBypass.decidedAt` | Date |  |
| `hrDecision.status` | String |  |
| `hrDecision.comments` | String |  |
| `hrDecision.decidedBy` | ObjectId | ref User |
| `hrDecision.decidedAt` | Date |  |
| `requestedWithdrawal.reason` | String |  |
| `requestedWithdrawal.requestedBy` | ObjectId | ref User |
| `requestedWithdrawal.requestedAt` | Date |  |
| `requestedWithdrawal.decidedBy` | ObjectId | ref User |
| `requestedWithdrawal.decisionAt` | Date |  |
| `requestedWithdrawal.decision` | String |  |
| `statusBeforeWithdrawal` | String |  |
| `confirmedExitDate` | String |  |
| `completedAt` | Date |  |
| `accountDeactivatedAt` | Date |  |
| `accountDeactivatedBy` | ObjectId | ref User |
| `alumni.eligibleForRehire` | Boolean |  |
| `alumni.rehireDecisionBy` | ObjectId | ref User |
| `alumni.rehireDecisionAt` | Date |  |
| `alumni.privateNotes` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `history` | Array |  |
| `history[].actor` | ObjectId | required, ref User |
| `history[].action` | String | required |
| `history[].fromStatus` | String |  |
| `history[].toStatus` | String |  |
| `history[].comments` | String |  |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1
    },
    {}
  ],
  [
    {
      "status": 1
    },
    {}
  ],
  [
    {
      "active": 1
    },
    {}
  ],
  [
    {
      "employee": 1,
      "active": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "active": true
      }
    }
  ],
  [
    {
      "status": 1,
      "notice.confirmedLastWorkingDate": 1
    },
    {}
  ],
  [
    {
      "reportingManager": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "createdAt": -1
    },
    {}
  ]
]
```

## OffboardingConfig · `offboardingconfigs`

| Field | Type | Schema notes |
|---|---|---|
| `key` | String |  |
| `noticeRules` | Array |  |
| `noticeRules[].department` | String |  |
| `noticeRules[].employmentType` | String |  |
| `noticeRules[].probation` | Boolean |  |
| `noticeRules[].noticeDays` | Number | required |
| `noticeRules[].calendarType` | String | required |
| `noticeRules[].countStartDate` | Boolean | required |
| `noticeRules[].nonWorkingWeekdays` | Array |  |
| `noticeRules[].holidayDates` | Array |  |
| `noticeRules[].active` | Boolean |  |
| `noticeRules[]._id` | ObjectId |  |
| `clearanceTemplates` | Array |  |
| `clearanceTemplates[].name` | String | required |
| `clearanceTemplates[].department` | String | required |
| `clearanceTemplates[].responsibleRole` | String | required |
| `clearanceTemplates[].exitTypes` | Array |  |
| `clearanceTemplates[].dueOffsetDays` | Number |  |
| `clearanceTemplates[].required` | Boolean |  |
| `clearanceTemplates[].active` | Boolean |  |
| `clearanceTemplates[]._id` | ObjectId |  |
| `exitInterviewQuestions` | Array |  |
| `exitInterviewQuestions[].question` | String | required |
| `exitInterviewQuestions[].category` | String |  |
| `exitInterviewQuestions[].required` | Boolean |  |
| `exitInterviewQuestions[].active` | Boolean |  |
| `exitInterviewQuestions[]._id` | ObjectId |  |
| `documentRetentionYears` | Number |  |
| `holidaysLastConfiguredAt` | Date |  |
| `updatedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "key": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Onboarding · `onboardings`

| Field | Type | Schema notes |
|---|---|---|
| `onboardingNumber` | String |  |
| `employee` | ObjectId | required, ref User |
| `startedBy` | ObjectId | required, ref User |
| `recruitmentApplication` | ObjectId | ref RecruitmentApplication |
| `recruitmentOffer` | ObjectId | ref RecruitmentOffer |
| `template` | ObjectId | ref OnboardingTemplate |
| `templateSnapshot.requiredDocuments` | Array |  |
| `templateSnapshot.requiredDocuments[].category` | String |  |
| `templateSnapshot.requiredDocuments[].required` | Boolean |  |
| `templateSnapshot.requiredDocuments[]._id` | ObjectId |  |
| `templateSnapshot.requiredPolicies` | Array |  |
| `templateSnapshot.requiredPolicies[].policy` | ObjectId | ref CompanyPolicy |
| `templateSnapshot.requiredPolicies[].version` | Number |  |
| `templateSnapshot.requiredPolicies[].required` | Boolean |  |
| `templateSnapshot.requiredPolicies[]._id` | ObjectId |  |
| `templateSnapshot.trainingCourses` | Array |  |
| `templateSnapshot.trainingCourses[].course` | ObjectId | ref LearningCourse |
| `templateSnapshot.trainingCourses[].mandatory` | Boolean |  |
| `templateSnapshot.trainingCourses[].dueInDays` | Number |  |
| `templateSnapshot.trainingCourses[]._id` | ObjectId |  |
| `templateSnapshot.checklistTasks` | Array |  |
| `templateSnapshot.checklistTasks[].title` | String |  |
| `templateSnapshot.checklistTasks[].description` | String |  |
| `templateSnapshot.checklistTasks[].category` | String |  |
| `templateSnapshot.checklistTasks[].assignedRole` | String |  |
| `templateSnapshot.checklistTasks[].dueInDays` | Number |  |
| `templateSnapshot.checklistTasks[].priority` | String |  |
| `templateSnapshot.checklistTasks[].mandatory` | Boolean |  |
| `templateSnapshot.checklistTasks[]._id` | ObjectId |  |
| `templateSnapshot.collectBankDetails` | Boolean |  |
| `templateSnapshot.probationDurationDays` | Number |  |
| `templateSnapshot.officeLocation` | String |  |
| `status` | String |  |
| `active` | Boolean |  |
| `joiningDate` | Date | required |
| `department` | String | required |
| `designation` | String | required |
| `reportingManager` | ObjectId | ref User |
| `departmentHead` | ObjectId | ref User |
| `mentor` | ObjectId | ref User |
| `onboardingCoordinator` | ObjectId | ref User |
| `hrRepresentative` | ObjectId | ref User |
| `officeLocation` | String |  |
| `profile.personalEmail` | String |  |
| `profile.mobile` | String |  |
| `profile.alternatePhone` | String |  |
| `profile.gender` | String |  |
| `profile.bloodGroup` | String |  |
| `profile.dateOfBirth` | Date |  |
| `profile.currentAddress` | Embedded |  |
| `profile.currentAddress.line1` | String |  |
| `profile.currentAddress.line2` | String |  |
| `profile.currentAddress.city` | String |  |
| `profile.currentAddress.state` | String |  |
| `profile.currentAddress.country` | String |  |
| `profile.currentAddress.postalCode` | String |  |
| `profile.permanentAddress` | Embedded |  |
| `profile.permanentAddress.line1` | String |  |
| `profile.permanentAddress.line2` | String |  |
| `profile.permanentAddress.city` | String |  |
| `profile.permanentAddress.state` | String |  |
| `profile.permanentAddress.country` | String |  |
| `profile.permanentAddress.postalCode` | String |  |
| `profile.sameAsCurrentAddress` | Boolean |  |
| `profile.emergencyContacts` | Array |  |
| `profile.emergencyContacts[].name` | String |  |
| `profile.emergencyContacts[].relationship` | String |  |
| `profile.emergencyContacts[].phone` | String |  |
| `profile.emergencyContacts[].alternatePhone` | String |  |
| `profile.emergencyContacts[]._id` | ObjectId |  |
| `profile.education` | Array |  |
| `profile.education[].qualification` | String |  |
| `profile.education[].institution` | String |  |
| `profile.education[].university` | String |  |
| `profile.education[].specialization` | String |  |
| `profile.education[].passingYear` | Number |  |
| `profile.education[].grade` | String |  |
| `profile.education[]._id` | ObjectId |  |
| `profile.previousEmployment` | Array |  |
| `profile.previousEmployment[].companyName` | String |  |
| `profile.previousEmployment[].designation` | String |  |
| `profile.previousEmployment[].joiningDate` | Date |  |
| `profile.previousEmployment[].leavingDate` | Date |  |
| `profile.previousEmployment[].experienceYears` | Number |  |
| `profile.previousEmployment[].responsibilities` | String |  |
| `profile.previousEmployment[]._id` | ObjectId |  |
| `profile.noPreviousEmployment` | Boolean |  |
| `profile.submittedAt` | Date |  |
| `initialGoals` | Array |  |
| `initialGoals[].title` | String | required |
| `initialGoals[].description` | String |  |
| `initialGoals[].dueDate` | Date | required |
| `initialGoals[].status` | String |  |
| `initialGoals[].createdBy` | ObjectId | required, ref User |
| `initialGoals[].createdAt` | Date |  |
| `initialGoals[].completedAt` | Date |  |
| `initialGoals[]._id` | ObjectId |  |
| `managerFeedback` | Array |  |
| `managerFeedback[].manager` | ObjectId | required, ref User |
| `managerFeedback[].feedback` | String | required |
| `managerFeedback[].createdAt` | Date |  |
| `managerFeedback[]._id` | ObjectId |  |
| `statusHistory` | Array |  |
| `statusHistory[].status` | String | required |
| `statusHistory[].changedBy` | ObjectId | required, ref User |
| `statusHistory[].note` | String |  |
| `statusHistory[].createdAt` | Date |  |
| `activity` | Array |  |
| `activity[].type` | String | required |
| `activity[].actor` | ObjectId | required, ref User |
| `activity[].status` | String |  |
| `activity[].remarks` | String |  |
| `activity[].createdAt` | Date |  |
| `finalApproval.approvedBy` | ObjectId | ref User |
| `finalApproval.approvedAt` | Date |  |
| `finalApproval.note` | String |  |
| `completedAt` | Date |  |
| `cancelledAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "onboardingNumber": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "active": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "active": true
      }
    }
  ],
  [
    {
      "status": 1,
      "joiningDate": 1,
      "department": 1
    },
    {}
  ],
  [
    {
      "reportingManager": 1,
      "status": 1,
      "joiningDate": 1
    },
    {}
  ]
]
```

## OnboardingChecklist · `onboardingchecklists`

| Field | Type | Schema notes |
|---|---|---|
| `onboarding` | ObjectId | required, ref Onboarding |
| `employee` | ObjectId | required, ref User |
| `tasks` | Array |  |
| `tasks[].title` | String | required |
| `tasks[].description` | String |  |
| `tasks[].category` | String | required |
| `tasks[].assignedRole` | String |  |
| `tasks[].assignedTo` | ObjectId | ref User |
| `tasks[].dueDate` | Date |  |
| `tasks[].priority` | String |  |
| `tasks[].status` | String |  |
| `tasks[].mandatory` | Boolean |  |
| `tasks[].completedAt` | Date |  |
| `tasks[].completionReason` | String |  |
| `tasks[].comments` | String |  |
| `tasks[].linkedTask` | ObjectId | ref Task |
| `tasks[].supportingDocuments` | Array | ref EmployeeDocument |
| `tasks[].history` | Array |  |
| `tasks[].history[].status` | String | required |
| `tasks[].history[].changedBy` | ObjectId | required, ref User |
| `tasks[].history[].note` | String |  |
| `tasks[].history[].createdAt` | Date |  |
| `tasks[].history[]._id` | ObjectId |  |
| `tasks[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "onboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1
    },
    {}
  ],
  [
    {
      "tasks.assignedTo": 1,
      "tasks.status": 1
    },
    {}
  ]
]
```

## OnboardingGeneratedDocument · `onboardinggenerateddocuments`

| Field | Type | Schema notes |
|---|---|---|
| `onboarding` | ObjectId | required, ref Onboarding |
| `employee` | ObjectId | required, ref User |
| `type` | String | required |
| `referenceNumber` | String | required |
| `version` | Number | required |
| `issuedBy` | ObjectId | required, ref User |
| `issuedAt` | Date | required |
| `snapshot` | Mixed | required |
| `authorized` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "referenceNumber": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "onboarding": 1,
      "type": 1,
      "version": -1
    },
    {}
  ],
  [
    {
      "onboarding": 1,
      "type": 1,
      "version": 1
    },
    {
      "unique": true
    }
  ]
]
```

## OnboardingMeeting · `onboardingmeetings`

| Field | Type | Schema notes |
|---|---|---|
| `onboarding` | ObjectId | required, ref Onboarding |
| `employee` | ObjectId | required, ref User |
| `manager` | ObjectId | required, ref User |
| `topic` | String | required |
| `startsAt` | Date | required |
| `durationMinutes` | Number |  |
| `location` | String |  |
| `meetingLink` | String |  |
| `notes` | String |  |
| `status` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].actor` | ObjectId | required, ref User |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "manager": 1,
      "startsAt": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "employee": 1,
      "startsAt": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "onboarding": 1,
      "startsAt": 1
    },
    {}
  ]
]
```

## OnboardingTemplate · `onboardingtemplates`

| Field | Type | Schema notes |
|---|---|---|
| `name` | String | required |
| `description` | String |  |
| `department` | String |  |
| `designation` | String |  |
| `active` | Boolean |  |
| `officeLocation` | String |  |
| `probationDurationDays` | Number |  |
| `collectBankDetails` | Boolean |  |
| `requiredDocuments` | Array |  |
| `requiredDocuments[].category` | String | required |
| `requiredDocuments[].required` | Boolean |  |
| `requiredDocuments[]._id` | ObjectId |  |
| `policies` | Array |  |
| `policies[].policy` | ObjectId | required, ref CompanyPolicy |
| `policies[].required` | Boolean |  |
| `policies[]._id` | ObjectId |  |
| `trainingCourses` | Array |  |
| `trainingCourses[].course` | ObjectId | required, ref LearningCourse |
| `trainingCourses[].mandatory` | Boolean |  |
| `trainingCourses[].dueInDays` | Number |  |
| `trainingCourses[]._id` | ObjectId |  |
| `checklistTasks` | Array |  |
| `checklistTasks[].title` | String | required |
| `checklistTasks[].description` | String |  |
| `checklistTasks[].category` | String | required |
| `checklistTasks[].assignedRole` | String |  |
| `checklistTasks[].dueInDays` | Number |  |
| `checklistTasks[].priority` | String |  |
| `checklistTasks[].mandatory` | Boolean |  |
| `checklistTasks[]._id` | ObjectId |  |
| `createdBy` | ObjectId | required, ref User |
| `updatedBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "active": 1,
      "department": 1,
      "designation": 1
    },
    {}
  ],
  [
    {
      "department": 1,
      "designation": 1
    },
    {
      "unique": true,
      "partialFilterExpression": {
        "active": true
      }
    }
  ]
]
```

## Payroll · `payrolls`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `employeeId` | String | required |
| `employeeName` | String | required |
| `department` | String |  |
| `designation` | String |  |
| `month` | String | required |
| `basicSalary` | Number |  |
| `hra` | Number |  |
| `medicalAllowance` | Number |  |
| `travelAllowance` | Number |  |
| `specialAllowance` | Number |  |
| `bonus` | Number |  |
| `incentives` | Number |  |
| `pf` | Number |  |
| `esi` | Number |  |
| `tds` | Number |  |
| `lossOfPay` | Number |  |
| `otherDeductions` | Number |  |
| `grossSalary` | Number |  |
| `totalAllowances` | Number |  |
| `totalDeductions` | Number |  |
| `netSalary` | Number |  |
| `overtimePay` | Number |  |
| `arrears` | Number |  |
| `professionalTax` | Number |  |
| `reimbursementPaise` | Number |  |
| `reviewRequired` | Boolean |  |
| `approvedAt` | Date |  |
| `approvedBy` | ObjectId | ref User |
| `lastEditor` | ObjectId | ref User |
| `status` | String |  |
| `paymentDate` | Date |  |
| `paymentMode` | String |  |
| `transactionReference` | String |  |
| `remarks` | String |  |
| `generatedBy` | ObjectId | required, ref User |
| `paidBy` | ObjectId | ref User |
| `auditLog` | Array |  |
| `auditLog[].action` | String | required |
| `auditLog[].performedBy` | ObjectId | required, ref User |
| `auditLog[].timestamp` | Date |  |
| `auditLog[].priorAmounts` | Mixed |  |
| `auditLog[].revisedAmounts` | Mixed |  |
| `auditLog[].netSalary` | Number |  |
| `auditLog[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "month": 1
    },
    {
      "unique": true
    }
  ]
]
```

## PayrollJurisdiction · `payrolljurisdictions`

| Field | Type | Schema notes |
|---|---|---|
| `month` | String |  |
| `department` | String |  |
| `jurisdiction` | String |  |
| `reference` | String |  |
| `configuredBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "month": 1,
      "department": 1
    },
    {
      "unique": true
    }
  ]
]
```

## PerformanceAppraisal · `performanceappraisals`

| Field | Type | Schema notes |
|---|---|---|
| `cycle` | ObjectId | required, ref PerformanceCycle |
| `employee` | ObjectId | required, ref User |
| `submittedBy` | ObjectId | required, ref User |
| `status` | String |  |
| `promotionRecommendation` | String |  |
| `salaryRecommendation` | Number |  |
| `bonusRecommendation` | Number |  |
| `rationale` | String | required |
| `decisionNote` | String |  |
| `decidedBy` | ObjectId | ref User |
| `decidedAt` | Date |  |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].status` | String | required |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "cycle": 1,
      "employee": 1
    },
    {
      "unique": true
    }
  ]
]
```

## PerformanceCheckIn · `performancecheckins`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `manager` | ObjectId | required, ref User |
| `scheduledAt` | Date | required |
| `durationMinutes` | Number |  |
| `status` | String |  |
| `employeeNotes` | String |  |
| `managerNotes` | String |  |
| `actionItems` | Array |  |
| `actionItems[].description` | String | required |
| `actionItems[].assignedTo` | ObjectId | required, ref User |
| `actionItems[].dueDate` | Date | required |
| `actionItems[].task` | ObjectId | ref Task |
| `actionItems[].completedAt` | Date |  |
| `actionItems[]._id` | ObjectId |  |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].action` | String | required |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "scheduledAt": 1
    },
    {}
  ],
  [
    {
      "manager": 1,
      "scheduledAt": 1
    },
    {}
  ]
]
```

## PerformanceCompetency · `performancecompetencies`

| Field | Type | Schema notes |
|---|---|---|
| `key` | String | required |
| `name` | String | required |
| `category` | String | required |
| `description` | String |  |
| `active` | Boolean |  |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "key": 1
    },
    {
      "unique": true
    }
  ]
]
```

## PerformanceCycle · `performancecycles`

| Field | Type | Schema notes |
|---|---|---|
| `name` | String | required |
| `description` | String |  |
| `startDate` | Date | required |
| `endDate` | Date | required |
| `selfReviewDeadline` | Date |  |
| `managerReviewDeadline` | Date |  |
| `status` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].status` | String | required |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `completedAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "name": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "status": 1,
      "startDate": -1
    },
    {}
  ]
]
```

## PerformanceFeedback · `performancefeedbacks`

| Field | Type | Schema notes |
|---|---|---|
| `cycle` | ObjectId | required, ref PerformanceCycle |
| `recipient` | ObjectId | required, ref User |
| `respondent` | ObjectId | required, hidden by default, ref User |
| `rating` | Number | required |
| `comment` | String | required |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "cycle": 1,
      "recipient": 1,
      "respondent": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "cycle": 1,
      "recipient": 1
    },
    {}
  ]
]
```

## PerformanceGoal · `performancegoals`

| Field | Type | Schema notes |
|---|---|---|
| `cycle` | ObjectId | required, ref PerformanceCycle |
| `employee` | ObjectId | required, ref User |
| `createdBy` | ObjectId | required, ref User |
| `title` | String | required |
| `description` | String |  |
| `type` | String | required |
| `category` | String |  |
| `weight` | Number | required |
| `dueDate` | Date | required |
| `progress` | Number |  |
| `status` | String |  |
| `keyResults` | Array |  |
| `keyResults[].title` | String | required |
| `keyResults[].target` | String | required |
| `keyResults[].current` | String |  |
| `keyResults[].progress` | Number |  |
| `keyResults[]._id` | ObjectId |  |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].note` | String |  |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "cycle": 1,
      "status": 1
    },
    {}
  ]
]
```

## PerformancePlan · `performanceplans`

| Field | Type | Schema notes |
|---|---|---|
| `cycle` | ObjectId | ref PerformanceCycle |
| `employee` | ObjectId | required, ref User |
| `createdBy` | ObjectId | required, ref User |
| `reason` | String | required |
| `startDate` | Date | required |
| `endDate` | Date | required |
| `milestones` | Array |  |
| `milestones[].title` | String | required |
| `milestones[].dueDate` | Date | required |
| `milestones[].completedAt` | Date |  |
| `milestones[]._id` | ObjectId |  |
| `status` | String |  |
| `outcome` | String |  |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].status` | String | required |
| `history[].note` | String |  |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "status": 1
    },
    {}
  ]
]
```

## PerformanceReview · `performancereviews`

| Field | Type | Schema notes |
|---|---|---|
| `cycle` | ObjectId | required, ref PerformanceCycle |
| `employee` | ObjectId | required, ref User |
| `reviewer` | ObjectId | required, ref User |
| `type` | String | required |
| `status` | String |  |
| `ratings` | Array |  |
| `ratings[].category` | String | required |
| `ratings[].rating` | Number | required |
| `ratings[].weight` | Number | required |
| `ratings[].comment` | String |  |
| `overallScore` | Number |  |
| `strengths` | String |  |
| `improvementAreas` | String |  |
| `summary` | String |  |
| `finalizedBy` | ObjectId | ref User |
| `finalizedAt` | Date |  |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].status` | String | required |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "cycle": 1,
      "employee": 1,
      "reviewer": 1,
      "type": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "cycle": 1,
      "status": 1
    },
    {}
  ]
]
```

## PerformanceSkill · `performanceskills`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `competency` | ObjectId | required, ref PerformanceCompetency |
| `selfRating` | Number |  |
| `assessedRating` | Number |  |
| `notes` | String |  |
| `assessedBy` | ObjectId | ref User |
| `assessedAt` | Date |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "competency": 1
    },
    {
      "unique": true
    }
  ]
]
```

## PerformanceSuccessionPlan · `performancesuccessionplans`

| Field | Type | Schema notes |
|---|---|---|
| `department` | String | required |
| `roleTitle` | String | required |
| `incumbent` | ObjectId | ref User |
| `criticality` | String |  |
| `successors` | Array |  |
| `successors[].employee` | ObjectId | required, ref User |
| `successors[].readiness` | String | required |
| `successors[].strengths` | String |  |
| `successors[].developmentNeeds` | String |  |
| `status` | String |  |
| `createdBy` | ObjectId | required, ref User |
| `history` | Array |  |
| `history[].changedBy` | ObjectId | required, ref User |
| `history[].action` | String | required |
| `history[].changedAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "department": 1,
      "status": 1
    },
    {}
  ]
]
```

## PolicyAcknowledgement · `policyacknowledgements`

| Field | Type | Schema notes |
|---|---|---|
| `policy` | ObjectId | required, ref CompanyPolicy |
| `employee` | ObjectId | required, ref User |
| `onboarding` | ObjectId | required, ref Onboarding |
| `version` | Number | required |
| `acknowledgedAt` | Date | required |
| `acknowledgementText` | String | required |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "policy": 1,
      "employee": 1,
      "version": 1,
      "onboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "onboarding": 1
    },
    {}
  ]
]
```

## ProbationReview · `probationreviews`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | required, ref User |
| `onboarding` | ObjectId | required, ref Onboarding |
| `joiningDate` | Date | required |
| `probationStartDate` | Date | required |
| `durationDays` | Number | required |
| `expectedCompletionDate` | Date | required |
| `reviewDate` | Date | required |
| `reportingManager` | ObjectId | ref User |
| `hrReviewer` | ObjectId | ref User |
| `managerComments` | String |  |
| `employeeFeedback` | String |  |
| `status` | String |  |
| `extensionDays` | Number |  |
| `confirmationApprovedBy` | ObjectId | ref User |
| `confirmationApprovedAt` | Date |  |
| `history` | Array |  |
| `history[].action` | String | required |
| `history[].actor` | ObjectId | required, ref User |
| `history[].note` | String |  |
| `history[].reviewDate` | Date |  |
| `history[].createdAt` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "onboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "onboarding": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "status": 1,
      "reviewDate": 1
    },
    {}
  ],
  [
    {
      "reportingManager": 1,
      "status": 1
    },
    {}
  ]
]
```

## RecruitmentApplication · `recruitmentapplications`

| Field | Type | Schema notes |
|---|---|---|
| `candidate` | ObjectId | required, ref Candidate |
| `job` | ObjectId | required, ref JobOpening |
| `source` | String |  |
| `applicationDate` | Date |  |
| `status` | String |  |
| `assignedRecruiter` | ObjectId | ref User |
| `notes` | String |  |
| `rejectionReason` | String |  |
| `statusHistory` | Array |  |
| `statusHistory[].status` | String | required |
| `statusHistory[].changedBy` | ObjectId | required, ref User |
| `statusHistory[].changedAt` | Date |  |
| `statusHistory[].note` | String |  |
| `statusHistory[]._id` | ObjectId |  |
| `comments` | Array |  |
| `comments[].user` | ObjectId | required, ref User |
| `comments[].message` | String | required |
| `comments[].createdAt` | Date |  |
| `comments[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "candidate": 1,
      "job": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "job": 1,
      "status": 1,
      "applicationDate": -1
    },
    {}
  ]
]
```

## RecruitmentInterview · `recruitmentinterviews`

| Field | Type | Schema notes |
|---|---|---|
| `application` | ObjectId | required, ref RecruitmentApplication |
| `startsAt` | Date | required |
| `endsAt` | Date | required |
| `durationMinutes` | Number |  |
| `interviewers` | Array | ref User |
| `round` | String | required |
| `mode` | String |  |
| `meetingLink` | String |  |
| `location` | String |  |
| `notes` | String |  |
| `feedback` | String |  |
| `rating` | Number |  |
| `status` | String |  |
| `cancelledAt` | Date |  |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "startsAt": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "interviewers": 1,
      "startsAt": 1
    },
    {}
  ]
]
```

## RecruitmentOffer · `recruitmentoffers`

| Field | Type | Schema notes |
|---|---|---|
| `application` | ObjectId | required, ref RecruitmentApplication |
| `designation` | String | required |
| `department` | ObjectId | required, ref Department |
| `joiningDate` | Date | required |
| `salary` | Number | required |
| `salaryStructure` | String |  |
| `reportingManager` | ObjectId | required, ref User |
| `expiresAt` | Date | required |
| `approvalStatus` | String |  |
| `managerApproval` | String |  |
| `managerApprovedBy` | ObjectId | ref User |
| `status` | String |  |
| `approvedBy` | ObjectId | ref User |
| `approvedAt` | Date |  |
| `responseAt` | Date |  |
| `createdBy` | ObjectId | required, ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "application": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "status": 1,
      "expiresAt": 1
    },
    {}
  ]
]
```

## ReportingChart · `reportingcharts`

| Field | Type | Schema notes |
|---|---|---|
| `key` | String |  |
| `links` | Map |  |
| `links.$*` | String |  |
| `history` | Array |  |
| `history[].employee` | ObjectId | ref User |
| `history[].manager` | ObjectId | ref User |
| `history[].actor` | ObjectId | ref User |
| `history[].at` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "key": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Roster · `rosters`

| Field | Type | Schema notes |
|---|---|---|
| `employee` | ObjectId | ref User |
| `employeeId` | String |  |
| `department` | String |  |
| `date` | String |  |
| `shift` | String |  |
| `starts` | Date |  |
| `ends` | Date |  |
| `grace` | Number |  |
| `breakMinutes` | Number |  |
| `overtime` | Number |  |
| `slots` | Array |  |
| `request` | String |  |
| `swap.peer` | ObjectId | ref Roster |
| `swap.employeeId` | String |  |
| `swap.shift` | String |  |
| `swap.state` | String |  |
| `history` | Array |  |
| `history[].action` | String |  |
| `history[].author` | String |  |
| `history[].at` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employee": 1,
      "date": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "slots": 1
    },
    {
      "unique": true
    }
  ]
]
```

## SalaryTemplate · `salarytemplates`

| Field | Type | Schema notes |
|---|---|---|
| `name` | String |  |
| `amounts` | Mixed |  |
| `createdBy` | ObjectId | ref User |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "name": 1
    },
    {
      "unique": true
    }
  ]
]
```

## SavedReport · `savedreports`

| Field | Type | Schema notes |
|---|---|---|
| `owner` | ObjectId | ref User |
| `name` | String |  |
| `options` | Mixed |  |
| `_id` | ObjectId |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "owner": 1
    },
    {}
  ]
]
```

## ServiceLevel · `servicelevels`

| Field | Type | Schema notes |
|---|---|---|
| `priority` | String | required |
| `hours` | Number |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "priority": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Shift · `shifts`

| Field | Type | Schema notes |
|---|---|---|
| `name` | String |  |
| `kind` | String |  |
| `start` | String |  |
| `end` | String |  |
| `grace` | Number |  |
| `breakMinutes` | Number |  |
| `overtime` | Number |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "name": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Task · `tasks`

| Field | Type | Schema notes |
|---|---|---|
| `taskId` | String | required |
| `title` | String | required |
| `description` | String |  |
| `assignedTo` | ObjectId | required, ref User |
| `assignedBy` | ObjectId | required, ref User |
| `onboardingChecklist` | ObjectId | ref OnboardingChecklist |
| `department` | String |  |
| `priority` | String |  |
| `status` | String |  |
| `progress` | Number |  |
| `startDate` | Date | required |
| `dueDate` | Date | required |
| `completedAt` | Date |  |
| `comments` | Array |  |
| `comments[].user` | ObjectId | required, ref User |
| `comments[].message` | String | required |
| `comments[]._id` | ObjectId |  |
| `comments[].createdAt` | Date |  |
| `comments[].updatedAt` | Date |  |
| `activities` | Array |  |
| `activities[].performedBy` | ObjectId | required, ref User |
| `activities[].action` | String | required |
| `activities[].timestamp` | Date |  |
| `activities[]._id` | ObjectId |  |
| `handoverHistory` | Array |  |
| `handoverHistory[].offboarding` | ObjectId | required, ref Offboarding |
| `handoverHistory[].previousAssignee` | ObjectId | required, ref User |
| `handoverHistory[].newAssignee` | ObjectId | required, ref User |
| `handoverHistory[].approvedBy` | ObjectId | required, ref User |
| `handoverHistory[].approvedAt` | Date |  |
| `handoverHistory[]._id` | ObjectId |  |
| `isDeleted` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "taskId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "assignedTo": 1,
      "isDeleted": 1,
      "status": 1
    },
    {}
  ],
  [
    {
      "department": 1,
      "isDeleted": 1
    },
    {}
  ],
  [
    {
      "dueDate": 1
    },
    {}
  ],
  [
    {
      "onboardingChecklist": 1
    },
    {
      "unique": true,
      "sparse": true
    }
  ],
  [
    {
      "handoverHistory.offboarding": 1
    },
    {}
  ]
]
```

## Ticket · `tickets`

| Field | Type | Schema notes |
|---|---|---|
| `code` | String |  |
| `employee` | ObjectId | ref User |
| `agent` | ObjectId | ref User |
| `agentCode` | String |  |
| `category` | String | required |
| `priority` | String | required |
| `description` | String |  |
| `file.key` | String |  |
| `file.originalName` | String |  |
| `file.mimeType` | String |  |
| `file.size` | Number |  |
| `status` | String |  |
| `due` | Date |  |
| `resolved` | Date |  |
| `rating` | Number |  |
| `history` | Array |  |
| `history[].action` | String |  |
| `history[].note` | String |  |
| `history[].author` | String |  |
| `history[].internal` | Boolean |  |
| `history[].at` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "code": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "employee": 1,
      "updatedAt": -1
    },
    {}
  ]
]
```

## User · `users`

| Field | Type | Schema notes |
|---|---|---|
| `employeeId` | String | required |
| `name` | String | required |
| `email` | String | required |
| `password` | String | required, hidden by default |
| `role` | String |  |
| `phone` | String |  |
| `department` | String |  |
| `designation` | String |  |
| `gender` | String |  |
| `dateOfBirth` | Date |  |
| `joiningDate` | Date |  |
| `employmentType` | String |  |
| `salary` | Number | hidden by default |
| `address` | String |  |
| `emergencyContact` | String |  |
| `profilePhoto` | String |  |
| `isActive` | Boolean |  |
| `isDeleted` | Boolean |  |
| `sessionId` | String | hidden by default |
| `lastLogin` | Date |  |
| `mfaSecret` | String | hidden by default |
| `mfaCounter` | Number | hidden by default |
| `mfaRecovery` | Array | hidden by default |
| `mfaPending` | String | hidden by default |
| `mfaUntil` | Date | hidden by default |
| `passwordChangedAt` | Date | hidden by default |
| `loginHistory` | Array | hidden by default |
| `resetPasswordToken` | String | hidden by default |
| `resetPasswordExpires` | Date | hidden by default |
| `activationToken` | String | hidden by default |
| `activationExpires` | Date | hidden by default |
| `activationOtpHash` | String | hidden by default |
| `activationOtpExpires` | Date | hidden by default |
| `activationOtpAttempts` | Number | hidden by default |
| `activationOtpSentAt` | Date | hidden by default |
| `accountActivated` | Boolean |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "employeeId": 1
    },
    {
      "unique": true
    }
  ],
  [
    {
      "email": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Workflow · `workflows`

| Field | Type | Schema notes |
|---|---|---|
| `key` | String |  |
| `summary` | String |  |
| `category` | String |  |
| `recipient` | ObjectId | ref User |
| `message` | String |  |
| `status` | String |  |
| `history` | Array |  |
| `history[].action` | String |  |
| `history[].actor` | ObjectId | ref User |
| `history[].at` | Date |  |
| `history[]._id` | ObjectId |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "key": 1
    },
    {
      "unique": true
    }
  ]
]
```

## WorkingWeek · `workingweeks`

| Field | Type | Schema notes |
|---|---|---|
| `key` | String |  |
| `off` | Array |  |
| `_id` | ObjectId |  |
| `createdAt` | Date |  |
| `updatedAt` | Date |  |
| `__v` | Number |  |

Indexes declared by the schema, in addition to MongoDB’s default ID index

```json
[
  [
    {
      "key": 1
    },
    {
      "unique": true
    }
  ]
]
```

## Reference graph

Each edge indicates the presence of a reference. Multiplicity is schematic. See the field table for arrays and required values.

```mermaid
erDiagram
  Activity }o--o{ User : refers_to
  AnnualLeavePolicy }o--o{ User : refers_to
  Article }o--o{ User : refers_to
  AssetAllocation }o--o{ User : refers_to
  AssetAllocation }o--o{ Onboarding : refers_to
  AssetAllocation }o--o{ Offboarding : refers_to
  AssetAllocation }o--o{ ExitFile : refers_to
  Attendance }o--o{ Roster : refers_to
  Attendance }o--o{ User : refers_to
  Attendance }o--o{ Leave : refers_to
  AttendanceCorrection }o--o{ User : refers_to
  Candidate }o--o{ User : refers_to
  CelebrationConsent }o--o{ User : refers_to
  CompanyPolicy }o--o{ User : refers_to
  Conversation }o--o{ User : refers_to
  DataRequest }o--o{ User : refers_to
  Department }o--o{ User : refers_to
  DocumentRequirement }o--o{ User : refers_to
  DocumentRetentionPolicy }o--o{ User : refers_to
  EmployeeBankDetails }o--o{ User : refers_to
  EmployeeBankDetails }o--o{ Onboarding : refers_to
  EmployeeBankDetails }o--o{ EmployeeDocument : refers_to
  EmployeeDocument }o--o{ User : refers_to
  EmployeeDocument }o--o{ Onboarding : refers_to
  EngagementPost }o--o{ User : refers_to
  ExitClearance }o--o{ Offboarding : refers_to
  ExitClearance }o--o{ User : refers_to
  ExitClearance }o--o{ ExitFile : refers_to
  ExitDocument }o--o{ Offboarding : refers_to
  ExitDocument }o--o{ User : refers_to
  ExitFile }o--o{ Offboarding : refers_to
  ExitFile }o--o{ User : refers_to
  ExitInterview }o--o{ Offboarding : refers_to
  ExitInterview }o--o{ User : refers_to
  Expense }o--o{ User : refers_to
  Expense }o--o{ Payroll : refers_to
  FinalSettlement }o--o{ Offboarding : refers_to
  FinalSettlement }o--o{ User : refers_to
  HolidayDelivery }o--o{ User : refers_to
  InventoryEvidence }o--o{ AssetAllocation : refers_to
  InventoryEvidence }o--o{ User : refers_to
  JobOpening }o--o{ Department : refers_to
  JobOpening }o--o{ User : refers_to
  KnowledgeTransfer }o--o{ Offboarding : refers_to
  KnowledgeTransfer }o--o{ User : refers_to
  KnowledgeTransfer }o--o{ ExitFile : refers_to
  KnowledgeTransfer }o--o{ Task : refers_to
  LearningAssignmentSubmission }o--o{ LearningEnrollment : refers_to
  LearningAssignmentSubmission }o--o{ LearningCourse : refers_to
  LearningAssignmentSubmission }o--o{ User : refers_to
  LearningCertificate }o--o{ LearningEnrollment : refers_to
  LearningCertificate }o--o{ User : refers_to
  LearningCertificate }o--o{ LearningCourse : refers_to
  LearningCourse }o--o{ User : refers_to
  LearningCourse }o--o{ LearningSession : refers_to
  LearningEnrollment }o--o{ LearningCourse : refers_to
  LearningEnrollment }o--o{ User : refers_to
  LearningFeedback }o--o{ LearningCourse : refers_to
  LearningFeedback }o--o{ User : refers_to
  LearningPath }o--o{ LearningCourse : refers_to
  LearningPath }o--o{ User : refers_to
  LearningPathAssignment }o--o{ LearningPath : refers_to
  LearningPathAssignment }o--o{ User : refers_to
  LearningProfile }o--o{ User : refers_to
  LearningProfile }o--o{ LearningCourse : refers_to
  LearningQuizAttempt }o--o{ LearningEnrollment : refers_to
  LearningQuizAttempt }o--o{ LearningCourse : refers_to
  LearningQuizAttempt }o--o{ User : refers_to
  LearningSession }o--o{ User : refers_to
  LearningSession }o--o{ LearningCourse : refers_to
  Leave }o--o{ User : refers_to
  LeaveCreditEntry }o--o{ User : refers_to
  LeaveCreditRule }o--o{ User : refers_to
  LockerGrant }o--o{ User : refers_to
  ManagedDocument }o--o{ User : refers_to
  Notification }o--o{ User : refers_to
  NotificationPreferences }o--o{ User : refers_to
  Offboarding }o--o{ User : refers_to
  Offboarding }o--o{ ExitFile : refers_to
  OffboardingConfig }o--o{ User : refers_to
  Onboarding }o--o{ User : refers_to
  Onboarding }o--o{ RecruitmentApplication : refers_to
  Onboarding }o--o{ RecruitmentOffer : refers_to
  Onboarding }o--o{ OnboardingTemplate : refers_to
  Onboarding }o--o{ CompanyPolicy : refers_to
  Onboarding }o--o{ LearningCourse : refers_to
  OnboardingChecklist }o--o{ Onboarding : refers_to
  OnboardingChecklist }o--o{ User : refers_to
  OnboardingChecklist }o--o{ Task : refers_to
  OnboardingChecklist }o--o{ EmployeeDocument : refers_to
  OnboardingGeneratedDocument }o--o{ Onboarding : refers_to
  OnboardingGeneratedDocument }o--o{ User : refers_to
  OnboardingMeeting }o--o{ Onboarding : refers_to
  OnboardingMeeting }o--o{ User : refers_to
  OnboardingTemplate }o--o{ CompanyPolicy : refers_to
  OnboardingTemplate }o--o{ LearningCourse : refers_to
  OnboardingTemplate }o--o{ User : refers_to
  Payroll }o--o{ User : refers_to
  PayrollJurisdiction }o--o{ User : refers_to
  PerformanceAppraisal }o--o{ PerformanceCycle : refers_to
  PerformanceAppraisal }o--o{ User : refers_to
  PerformanceCheckIn }o--o{ User : refers_to
  PerformanceCheckIn }o--o{ Task : refers_to
  PerformanceCompetency }o--o{ User : refers_to
  PerformanceCycle }o--o{ User : refers_to
  PerformanceFeedback }o--o{ PerformanceCycle : refers_to
  PerformanceFeedback }o--o{ User : refers_to
  PerformanceGoal }o--o{ PerformanceCycle : refers_to
  PerformanceGoal }o--o{ User : refers_to
  PerformancePlan }o--o{ PerformanceCycle : refers_to
  PerformancePlan }o--o{ User : refers_to
  PerformanceReview }o--o{ PerformanceCycle : refers_to
  PerformanceReview }o--o{ User : refers_to
  PerformanceSkill }o--o{ User : refers_to
  PerformanceSkill }o--o{ PerformanceCompetency : refers_to
  PerformanceSuccessionPlan }o--o{ User : refers_to
  PolicyAcknowledgement }o--o{ CompanyPolicy : refers_to
  PolicyAcknowledgement }o--o{ User : refers_to
  PolicyAcknowledgement }o--o{ Onboarding : refers_to
  ProbationReview }o--o{ User : refers_to
  ProbationReview }o--o{ Onboarding : refers_to
  RecruitmentApplication }o--o{ Candidate : refers_to
  RecruitmentApplication }o--o{ JobOpening : refers_to
  RecruitmentApplication }o--o{ User : refers_to
  RecruitmentInterview }o--o{ RecruitmentApplication : refers_to
  RecruitmentInterview }o--o{ User : refers_to
  RecruitmentOffer }o--o{ RecruitmentApplication : refers_to
  RecruitmentOffer }o--o{ Department : refers_to
  RecruitmentOffer }o--o{ User : refers_to
  ReportingChart }o--o{ User : refers_to
  Roster }o--o{ User : refers_to
  SalaryTemplate }o--o{ User : refers_to
  SavedReport }o--o{ User : refers_to
  Task }o--o{ User : refers_to
  Task }o--o{ OnboardingChecklist : refers_to
  Task }o--o{ Offboarding : refers_to
  Ticket }o--o{ User : refers_to
  Workflow }o--o{ User : refers_to
```
